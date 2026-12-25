/*
 * =====================================================================
 * RESQMESH X — NODE A: EMERGENCY TRANSMITTER FIRMWARE
 * Board:    ESP32 DevKit V1
 * Modules:  SX127x LoRa (SPI), NEO-6M GPS (UART2), SOS Button, LED, Buzzer
 * Optional: SSD1306 I2C OLED (enable USE_OLED if attached)
 *
 * Libraries required (Arduino Library Manager):
 *   - LoRa by Sandeep Mistry
 *   - TinyGPSPlus by Mikal Hart
 *   - ArduinoJson by Benoit Blanchon (v7+)
 *
 * IMPORTANT: Copy secrets.example.h -> secrets.h and set RESQ_LORA_FREQ_HZ
 *            to a frequency permitted in your region before uploading.
 * =====================================================================
 */

#include <SPI.h>
#include <LoRa.h>
#include <TinyGPSPlus.h>
#include <ArduinoJson.h>
#include <Preferences.h>
#include "secrets.h"

#if RESQ_LORA_FREQ_HZ == 0UL
  #error "Please copy secrets.example.h to secrets.h and set RESQ_LORA_FREQ_HZ to your region's legally permitted frequency."
#endif

// ----- GPIO Pin Assignments (ESP32 DevKit V1) -----
#define LORA_SCK_PIN    18
#define LORA_MISO_PIN   19
#define LORA_MOSI_PIN   23
#define LORA_SS_PIN      5
#define LORA_RST_PIN    14
#define LORA_DIO0_PIN   26

#define GPS_RX_PIN      16  // Connect to NEO-6M TX
#define GPS_TX_PIN      17  // Connect to NEO-6M RX

#define SOS_BUTTON_PIN  27  // Active LOW push button to GND (INPUT_PULLUP)
#define STATUS_LED_PIN   2  // On-board blue LED or external status LED
#define BUZZER_PIN      25  // Optional active buzzer

// ----- Retry & Timing Parameters -----
#define MAX_TX_RETRIES     5
#define ACK_TIMEOUT_MS  2500
#define DEBOUNCE_MS      250

HardwareSerial gpsSerial(2);
TinyGPSPlus gps;
Preferences prefs;

uint32_t seqCounter = 0;
uint32_t lastButtonPressMs = 0;
bool lastButtonState = HIGH;

// CRC-16/CCITT-FALSE matching ResQMesh X web backend (src/lib/ai-priority.ts)
String computeCrc16Hex(const String &payload) {
  uint16_t crc = 0xFFFF;
  for (size_t i = 0; i < payload.length(); i++) {
    crc ^= ((uint16_t)payload[i]) << 8;
    for (uint8_t j = 0; j < 8; j++) {
      if (crc & 0x8000) crc = (crc << 1) ^ 0x1021;
      else crc <<= 1;
    }
  }
  char buf[5];
  snprintf(buf, sizeof(buf), "%04X", crc);
  return String(buf);
}

void blinkStatus(int times, int delayMs) {
  for (int i = 0; i < times; i++) {
    digitalWrite(STATUS_LED_PIN, HIGH);
    digitalWrite(BUZZER_PIN, HIGH);
    delay(delayMs);
    digitalWrite(STATUS_LED_PIN, LOW);
    digitalWrite(BUZZER_PIN, LOW);
    delay(delayMs);
  }
}

uint32_t nextSequence() {
  seqCounter++;
  prefs.putUInt("seq", seqCounter);
  return seqCounter;
}

String makeEventId(uint32_t seq) {
  char id[40];
  snprintf(id, sizeof(id), "EVT-HW-%lu-%lu", (unsigned long)seq, (unsigned long)(esp_random() & 0xFFFF));
  return String(id);
}

bool waitForAck(const String &eventId, unsigned long timeoutMs) {
  unsigned long start = millis();
  while (millis() - start < timeoutMs) {
    int packetSize = LoRa.parsePacket();
    if (packetSize > 0) {
      String incoming;
      while (LoRa.available()) {
        incoming += (char)LoRa.read();
      }
      Serial.print("[LORA RX] ");
      Serial.println(incoming);

      JsonDocument doc;
      if (deserializeJson(doc, incoming) == DeserializationError::Ok) {
        const char *type = doc["type"] | "";
        const char *ackId = doc["event_id"] | "";
        if (strcmp(type, "ACK") == 0 && eventId.equals(ackId)) {
          Serial.printf("[ACK OK] RSSI=%d dBm, SNR=%.1f dB\n", LoRa.packetRssi(), LoRa.packetSnr());
          return true;
        }
      }
    }
    delay(10);
  }
  return false;
}

void transmitSosEvent() {
  uint32_t seq = nextSequence();
  String eventId = makeEventId(seq);

  bool gpsValid = gps.location.isValid() && gps.location.age() < 10000;
  double lat = gpsValid ? gps.location.lat() : 0.0;
  double lng = gpsValid ? gps.location.lng() : 0.0;

  String category = "GENERAL_SOS";
  String crcInput = eventId + "|" + String(RESQ_NODE_ID) + "|" +
                    String(lat, 4) + "|" + String(lng, 4) + "|" + category;
  String crcHex = computeCrc16Hex(crcInput);

  JsonDocument doc;
  doc["type"] = "SOS";
  doc["event_id"] = eventId;
  doc["seq_num"] = seq;
  doc["device_id"] = RESQ_NODE_ID;
  doc["gateway_id"] = RESQ_GATEWAY_ID;
  doc["category"] = category;
  doc["reported_severity"] = 5;
  doc["affected_people"] = 1;
  doc["latitude"] = lat;
  doc["longitude"] = lng;
  doc["gps_valid"] = gpsValid;
  doc["battery_pct"] = 85; // Replace with ADC voltage divider reading if wired
  doc["checksum_crc16"] = crcHex;

  String packet;
  serializeJson(doc, packet);

  Serial.println("\n=== DISPATCHING EMERGENCY SOS ===");
  Serial.println(packet);

  bool acked = false;
  for (int attempt = 1; attempt <= MAX_TX_RETRIES; attempt++) {
    Serial.printf("[TX Attempt %d/%d] Sending %u bytes...\n", attempt, MAX_TX_RETRIES, packet.length());
    digitalWrite(STATUS_LED_PIN, HIGH);
    LoRa.beginPacket();
    LoRa.print(packet);
    LoRa.endPacket();
    digitalWrite(STATUS_LED_PIN, LOW);

    if (waitForAck(eventId, ACK_TIMEOUT_MS)) {
      acked = true;
      break;
    }

    unsigned long backoff = 400UL * attempt;
    Serial.printf("[WARN] No ACK received. Retrying in %lu ms...\n", backoff);
    delay(backoff);
  }

  if (acked) {
    Serial.println("[SUCCESS] Emergency event acknowledged by Node B Gateway.");
    blinkStatus(2, 120);
  } else {
    Serial.println("[FAIL] Exhausted retries — no gateway ACK. Move to higher elevation and retry.");
    blinkStatus(5, 80);
  }
}

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("\n[ResQMesh X] Booting Node A — Emergency Transmitter");

  pinMode(SOS_BUTTON_PIN, INPUT_PULLUP);
  pinMode(STATUS_LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(STATUS_LED_PIN, LOW);
  digitalWrite(BUZZER_PIN, LOW);

  prefs.begin("resq_node_a", false);
  seqCounter = prefs.getUInt("seq", 100);

  gpsSerial.begin(9600, SERIAL_8N1, GPS_RX_PIN, GPS_TX_PIN);

  SPI.begin(LORA_SCK_PIN, LORA_MISO_PIN, LORA_MOSI_PIN, LORA_SS_PIN);
  LoRa.setPins(LORA_SS_PIN, LORA_RST_PIN, LORA_DIO0_PIN);

  if (!LoRa.begin(RESQ_LORA_FREQ_HZ)) {
    Serial.println("[ERROR] LoRa init failed! Check SX127x 3.3V power & SPI wiring.");
    while (true) {
      blinkStatus(1, 500);
    }
  }

  LoRa.setTxPower(RESQ_LORA_TX_POWER);
  LoRa.setSyncWord(RESQ_LORA_SYNC_WORD);
  LoRa.setSpreadingFactor(9);
  LoRa.enableCrc();

  Serial.println("[READY] Node A online. Waiting for SOS button press (GPIO 27)...");
  blinkStatus(1, 200);
}

void loop() {
  // Continuously feed TinyGPSPlus parser
  while (gpsSerial.available() > 0) {
    gps.encode(gpsSerial.read());
  }

  bool currentState = digitalRead(SOS_BUTTON_PIN);
  if (lastButtonState == HIGH && currentState == LOW) {
    if (millis() - lastButtonPressMs > DEBOUNCE_MS) {
      lastButtonPressMs = millis();
      transmitSosEvent();
    }
  }
  lastButtonState = currentState;

  // Periodic GPS status print every 15s
  static unsigned long lastDiag = 0;
  if (millis() - lastDiag > 15000) {
    lastDiag = millis();
    if (gps.location.isValid()) {
      Serial.printf("[GPS] FIX Lat=%.5f Lng=%.5f Sats=%u\n",
                    gps.location.lat(), gps.location.lng(), gps.satellites.value());
    } else {
      Serial.printf("[GPS] Searching... Chars=%lu\n", gps.charsProcessed());
    }
  }
}
