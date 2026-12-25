# ResQMesh X — Hardware Architecture, Wiring & Testing Guide

> **Scope Honesty:** This prototype uses **two real physical ESP32-LoRa nodes** (Node A Transmitter → Node B Gateway). It implements a validated point-to-point emergency link with store-and-forward cloud sync. Additional nodes (`VNODE-C-SIM`, `VNODE-D-SIM`) are virtual software devices in the digital twin simulation — **not** physical multi-hop mesh hardware.

> **Regulatory Compliance:** Radio frequency, antenna gain, duty cycle, and TX power **are not hardcoded** in the firmware. Copy `secrets.example.h` → `secrets.h` for each node and configure `RESQ_LORA_FREQ_HZ` and `RESQ_LORA_TX_POWER` strictly within the rules permitted by your country's telecom regulator (e.g., WPC India, FCC, ETSI). Never power on an SX127x transmitter without a properly matched antenna attached.

> **HTTPS Certificate Validation:** Node B firmware enforces strict TLS certificate validation (`client.setCACert(RESQ_ROOT_CA_PEM)`) and NTP clock synchronization — `setInsecure()` is **not** used. Export the issuing Root CA certificate for your deployed Vercel/custom HTTPS domain, paste it into `RESQ_ROOT_CA_PEM` in `hardware/node_b_gateway/secrets.h`, and set `RESQ_ROOT_CA_CONFIGURED 1` before compiling.

---

## 1. System Architecture

```text
[NODE A: Field Transmitter]          [NODE B: Receiver & Gateway]          [Cloud / Vercel]
ESP32 + SX127x + NEO-6M GPS   LoRa   ESP32 + SX127x + LittleFS    HTTPS    Next.js API Routes
SOS Button + LED + Buzzer    <====>  Wi-Fi + Dedup + ACK          =====>   /api/device/events
(CRC-16, ACK wait & retries)         (Queue retained until 2xx)            Supabase + Leaflet UI
```

---

## 2. Bill of Materials (2-Node Prototype)

| Component | Qty | Notes |
|---|---|---|
| ESP32 DevKit V1 (30-pin or 38-pin) | 2 | One for Node A, one for Node B |
| SX127x LoRa transceiver module (with matching antenna) | 2 | 3.3V logic ONLY |
| NEO-6M GPS module + ceramic antenna | 1 | For Node A |
| Tactile SOS push button | 1 | Momentary NO button |
| Active buzzer + status LED + 220Ω resistor | 1 set | Optional feedback |
| 0.96" SSD1306 I2C OLED display | 0–2 | Optional local readout |
| Regulated 5V USB / Li-Ion battery + protection | 2 | High-current burst supply |

---

## 3. GPIO Pin Assignments

### Node A — Emergency Transmitter

| Peripheral Pin | ESP32 GPIO | Direction / Notes |
|---|---|---|
| SX127x `VCC` | `3V3` | **NEVER connect to 5V/VIN!** |
| SX127x `GND` | `GND` | Common ground |
| SX127x `SCK` | `GPIO 18` | VSPI Clock |
| SX127x `MISO` | `GPIO 19` | VSPI MISO |
| SX127x `MOSI` | `GPIO 23` | VSPI MOSI |
| SX127x `NSS / CS` | `GPIO 5` | Chip Select |
| SX127x `RST` | `GPIO 14` | Reset |
| SX127x `DIO0` | `GPIO 26` | Packet TX/RX IRQ |
| NEO-6M `VCC` / `GND` | `3V3` or `VIN` / `GND` | Check your breakout board regulator |
| NEO-6M `TX` | `GPIO 16` (`RX2`) | UART2 receive |
| NEO-6M `RX` | `GPIO 17` (`TX2`) | UART2 transmit |
| SOS Button | `GPIO 27` → `GND` | Internal `INPUT_PULLUP` (Active LOW) |
| Status LED (+220Ω) | `GPIO 2` | Built-in / external LED |
| Active Buzzer | `GPIO 25` | Audible TX/ACK feedback |
| SSD1306 OLED (opt.) | `SDA: 21`, `SCL: 22` | I2C `0x3C`, `3V3` |

### Node B — Receiver & Wi-Fi Gateway

Uses the exact same SX127x LoRa SPI pinout (`18 / 19 / 23 / 5 / 14 / 26`), `GPIO 2` status LED, and optional I2C OLED (`21 / 22`).

---

## 4. Power Requirements & Reliability Notes

- ESP32 Wi-Fi TX + SX127x LoRa TX can draw brief **300–500 mA spikes**. Use short, thick power leads and consider a `470 µF` electrolytic capacitor across `3V3` and `GND` near the LoRa module to prevent brownout resets.
- Use a common ground between ESP32, LoRa, and GPS.
- Attach the matched antenna **before** applying power to avoid damaging the SX127x RF front end.

---

## 5. Emergency Packet Format (JSON over LoRa)

```json
{
  "type": "SOS",
  "event_id": "EVT-HW-101-4F2A",
  "seq_num": 101,
  "device_id": "NODE-A-TX-01",
  "gateway_id": "NODE-B-GW-01",
  "category": "GENERAL_SOS",
  "reported_severity": 5,
  "affected_people": 1,
  "latitude": 13.0827,
  "longitude": 80.2707,
  "gps_valid": true,
  "battery_pct": 85,
  "checksum_crc16": "A1B2"
}
```

**CRC-16 Input String (CCITT-FALSE, init `0xFFFF`, poly `0x1021`):**
```text
<event_id>|<device_id>|<lat_4_decimals>|<lng_4_decimals>|<category>
```

**ACK Downlink Packet (Node B → Node A):**
```json
{
  "type": "ACK",
  "event_id": "EVT-HW-101-4F2A",
  "seq_num": 101,
  "gateway_id": "NODE-B-GW-01"
}
```

---

## 6. Step-by-Step Hardware Testing Guide

1. **Bench Power & LoRa Check:** Connect both ESP32 boards via USB and open Serial Monitor at `115200` baud. Confirm neither prints `LoRa init failed!`.
2. **GPS Lock Test (Node A):** Move Node A outdoors with clear sky view for 60–120 seconds until Serial prints `[GPS] FIX Lat=... Lng=...`.
3. **End-to-End Online Test:** Ensure Node B joins Wi-Fi, press the SOS button on Node A, verify:
   - Node A logs `[ACK OK]` and double-beeps.
   - Node B logs `[LORA RX]`, `[LORA ACK SENT]`, and `[CLOUD SYNC] HTTP 201`.
   - Event appears immediately on `/dashboard`, `/sos`, and `/map` with `HARDWARE NODE` badge.
4. **Offline Store-and-Forward Test:** Disconnect Wi-Fi hotspot (Node B logs `[WIFI] Offline`). Press Node A SOS button again. Confirm Node B logs `[FS QUEUED]`. Turn hotspot back on and verify Node B automatically uploads queued records and prints `[QUEUE SUMMARY] Synced=1 | Retained=0`.
5. **Duplicate Prevention Test:** Open `/hardware` → **Live Gateway API Test Lab**, click **Send Test Packet** twice with the same Event ID, and confirm the second response returns `duplicate=true` and logs `DUPLICATE_DROPPED`.

---

## 7. Safety & Certification Disclaimer

ResQMesh X is an educational **hackathon prototype**. It is **not** a certified life-safety or emergency dispatch service and must not replace official emergency numbers or regulated search-and-rescue equipment.
