/*
 * =====================================================================
 * RESQMESH X — NODE B: EMERGENCY RECEIVER & WI-FI GATEWAY FIRMWARE
 * Board:    ESP32 DevKit V1
 * Modules:  SX127x LoRa (SPI), Wi-Fi, LittleFS persistent offline queue
 *
 * Functions:
 *   1. Continuously listen for LoRa SOS packets from Node A
 *   2. Validate JSON schema + CRC-16 checksum
 *   3. Detect duplicates using ring buffer of recent event_ids
 *   4. Persist new events locally in LittleFS (/queue.jsonl)
 *   5. Send LoRa ACK immediately back to Node A
 *   6. Sync queued events to Next.js POST /api/device/events over HTTPS
 *   7. Remove local queued event ONLY after server confirms HTTP 200/201
 *
 * IMPORTANT: Copy secrets.example.h -> secrets.h and configure radio +
 *            Wi-Fi + Vercel API endpoint + RESQ_GATEWAY_TOKEN.
 * =====================================================================
 */

#include <SPI.h>
#include <LoRa.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <ArduinoJson.h>
#include <LittleFS.h>
#include "secrets.h"

#if RESQ_LORA_FREQ_HZ == 0UL
  #error "Please copy secrets.example.h to secrets.h and set RESQ_LORA_FREQ_HZ to your region's legally permitted frequency."
#endif

#if !defined(RESQ_ROOT_CA_CONFIGURED) || RESQ_ROOT_CA_CONFIGURED == 0
  #error "TLS verification required: paste your server Root CA into RESQ_ROOT_CA_PEM and set RESQ_ROOT_CA_CONFIGURED 1 in secrets.h."
#endif

// ----- GPIO Pin Assignments -----
#define LORA_SCK_PIN    18
#define LORA_MISO_PIN   19
#define LORA_MOSI_PIN   23
#define LORA_SS_PIN      5
#define LORA_RST_PIN    14
#define LORA_DIO0_PIN   26
#define STATUS_LED_PIN   2

#define QUEUE_PATH      "/queue.jsonl"
#define QUEUE_TEMP_PATH "/queue_tmp.jsonl"
#define DEDUP_RING_SIZE 40
#define SYNC_INTERVAL_MS 8000

String seenEventIds[DEDUP_RING_SIZE];
int seenIndex = 0;
unsigned long lastSyncAttemptMs = 0;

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

bool isDuplicateEvent(const String &eventId) {
  for (int i = 0; i < DEDUP_RING_SIZE; i++) {
    if (seenEventIds[i] == eventId) return true;
  }
  return false;
}

void rememberEventId(const String &eventId) {
  seenEventIds[seenIndex] = eventId;
  seenIndex = (seenIndex + 1) % DEDUP_RING_SIZE;
}

void sendLoRaAck(const String &eventId, uint32_t seq) {
  JsonDocument ackDoc;
  ackDoc["type"] = "ACK";
  ackDoc["event_id"] = eventId;
  ackDoc["seq_num"] = seq;
  ackDoc["gateway_id"] = RESQ_GATEWAY_ID;

  String ackStr;
  serializeJson(ackDoc, ackStr);

  delay(80); // Small turnaround delay so Node A switches to RX
  LoRa.beginPacket();
  LoRa.print(ackStr);
  LoRa.endPacket();
  Serial.print("[LORA ACK SENT] ");
  Serial.println(ackStr);
}

bool appendToLocalQueue(const String &jsonLine) {
  File file = LittleFS.open(QUEUE_PATH, FILE_APPEND);
  if (!file) {
    Serial.println("[FS ERROR] Cannot open queue file for append!");
    return false;
  }
  file.println(jsonLine);
  file.close();
  Serial.println("[FS QUEUED] Event persisted locally in LittleFS.");
  return true;
}

#include <time.h>

static bool ntpSynced = false;

void ensureNtpTime() {
  if (ntpSynced || WiFi.status() != WL_CONNECTED) return;
  configTime(0, 0, "pool.ntp.org", "time.nist.gov");
  time_t now = time(nullptr);
  int tries = 0;
  while (now < 1700000000UL && tries < 10) {
    delay(250);
    now = time(nullptr);
    tries++;
  }
  if (now >= 1700000000UL) {
    ntpSynced = true;
    Serial.println("[NTP OK] System clock synchronized for TLS certificate validation.");
  } else {
    Serial.println("[NTP WARN] Clock not yet synced — retaining queued events until TLS time is valid.");
  }
}

bool uploadEventToCloud(const String &jsonPayload) {
  if (WiFi.status() != WL_CONNECTED) return false;

  // TLS certificate date checks require an accurate clock
  ensureNtpTime();
  if (!ntpSynced) return false;

  // Enforce HTTPS endpoint only
  if (!String(API_EVENTS_URL).startsWith("https://")) {
    Serial.println("[TLS ERROR] API_EVENTS_URL must use https://.");
    return false;
  }

  WiFiClientSecure client;
  client.setCACert(RESQ_ROOT_CA_PEM); // Strict Root CA certificate validation (never setInsecure)

  HTTPClient http;
  if (!http.begin(client, API_EVENTS_URL)) {
    Serial.println("[TLS ERROR] HTTPClient.begin() failed.");
    return false;
  }
  http.setTimeout(8000);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-gateway-token", RESQ_GATEWAY_TOKEN);

  int code = http.POST(jsonPayload);
  String body = http.getString();
  http.end();

  Serial.printf("[CLOUD SYNC] HTTP %d | %s\n", code, body.c_str());
  // Only delete local record if server explicitly confirmed storage (200 or 201)
  return (code == 200 || code == 201);
}

void flushLocalQueue() {
  if (!LittleFS.exists(QUEUE_PATH) || WiFi.status() != WL_CONNECTED) return;

  File inFile = LittleFS.open(QUEUE_PATH, FILE_READ);
  if (!inFile) return;

  File outFile = LittleFS.open(QUEUE_TEMP_PATH, FILE_WRITE);
  if (!outFile) {
    inFile.close();
    return;
  }

  int synced = 0, retained = 0;
  while (inFile.available()) {
    String line = inFile.readStringUntil('\n');
    line.trim();
    if (line.length() < 5) continue;

    if (uploadEventToCloud(line)) {
      synced++;
    } else {
      // Keep event on disk until server confirms receipt!
      outFile.println(line);
      retained++;
    }
  }

  inFile.close();
  outFile.close();

  LittleFS.remove(QUEUE_PATH);
  if (retained > 0) {
    LittleFS.rename(QUEUE_TEMP_PATH, QUEUE_PATH);
  } else {
    LittleFS.remove(QUEUE_TEMP_PATH);
  }

  if (synced > 0 || retained > 0) {
    Serial.printf("[QUEUE SUMMARY] Synced=%d | Retained=%d\n", synced, retained);
  }
}

void handleIncomingPacket(const String &raw, int rssi, float snr) {
  Serial.printf("\n[LORA RX] RSSI=%d SNR=%.1f | %s\n", rssi, snr, raw.c_str());

  JsonDocument doc;
  if (deserializeJson(doc, raw) != DeserializationError::Ok) {
    Serial.println("[DROP] Invalid JSON packet.");
    return;
  }

  if (strcmp(doc["type"] | "", "SOS") != 0) return;

  String eventId = doc["event_id"] | "";
  String deviceId = doc["device_id"] | "";
  uint32_t seq = doc["seq_num"] | 0;
  String category = doc["category"] | "GENERAL_SOS";
  double lat = doc["latitude"] | 0.0;
  double lng = doc["longitude"] | 0.0;
  String providedCrc = doc["checksum_crc16"] | "";

  if (eventId.length() < 4 || deviceId.length() < 2) {
    Serial.println("[DROP] Missing required event_id/device_id.");
    return;
  }

  // Verify CRC-16 integrity
  String crcInput = eventId + "|" + deviceId + "|" + String(lat, 4) + "|" + String(lng, 4) + "|" + category;
  String expectedCrc = computeCrc16Hex(crcInput);
  if (providedCrc.length() > 0 && !providedCrc.equalsIgnoreCase(expectedCrc)) {
    Serial.printf("[DROP] CRC mismatch! Got=%s Expected=%s\n", providedCrc.c_str(), expectedCrc.c_str());
    return;
  }

  // Always ACK valid packet so transmitter stops retrying
  sendLoRaAck(eventId, seq);

  if (isDuplicateEvent(eventId)) {
    Serial.println("[DEDUP] Duplicate event_id ignored (already processed).");
    return;
  }
  rememberEventId(eventId);

  // Enrich payload with gateway RF diagnostics
  doc["rssi"] = rssi;
  doc["snr"] = snr;
  doc["queued_offline"] = (WiFi.status() != WL_CONNECTED);

  String uploadPayload;
  serializeJson(doc, uploadPayload);

  digitalWrite(STATUS_LED_PIN, HIGH);
  if (WiFi.status() == WL_CONNECTED && uploadEventToCloud(uploadPayload)) {
    Serial.println("[SYNC OK] Event uploaded immediately to cloud.");
  } else {
    appendToLocalQueue(uploadPayload);
  }
  digitalWrite(STATUS_LED_PIN, LOW);
}

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("\n[ResQMesh X] Booting Node B — LoRa Wi-Fi Gateway");

  pinMode(STATUS_LED_PIN, OUTPUT);

  if (!LittleFS.begin(true)) {
    Serial.println("[ERROR] LittleFS mount failed!");
  } else {
    Serial.println("[FS OK] LittleFS mounted for offline store-and-forward queue.");
  }

  SPI.begin(LORA_SCK_PIN, LORA_MISO_PIN, LORA_MOSI_PIN, LORA_SS_PIN);
  LoRa.setPins(LORA_SS_PIN, LORA_RST_PIN, LORA_DIO0_PIN);

  if (!LoRa.begin(RESQ_LORA_FREQ_HZ)) {
    Serial.println("[ERROR] LoRa init failed! Check SX127x 3.3V power & SPI wiring.");
    while (true) {
      digitalWrite(STATUS_LED_PIN, !digitalRead(STATUS_LED_PIN));
      delay(400);
    }
  }

  LoRa.setTxPower(RESQ_LORA_TX_POWER);
  LoRa.setSyncWord(RESQ_LORA_SYNC_WORD);
  LoRa.setSpreadingFactor(9);
  LoRa.enableCrc();

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.printf("[WIFI] Connecting to %s (non-blocking — LoRa stays active)...\n", WIFI_SSID);
}

void loop() {
  int packetSize = LoRa.parsePacket();
  if (packetSize > 0) {
    String raw;
    while (LoRa.available()) {
      raw += (char)LoRa.read();
    }
    handleIncomingPacket(raw, LoRa.packetRssi(), LoRa.packetSnr());
  }

  if (millis() - lastSyncAttemptMs > SYNC_INTERVAL_MS) {
    lastSyncAttemptMs = millis();
    if (WiFi.status() == WL_CONNECTED) {
      flushLocalQueue();
    } else {
      Serial.println("[WIFI] Offline — continuing LoRa listen & LittleFS queuing.");
      WiFi.reconnect();
    }
  }
}
