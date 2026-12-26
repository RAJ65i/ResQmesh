import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Helper: load pure TS files by reading them or verifying contracts
const root = resolve(import.meta.dirname, "..");

// Re-implement CRC-16/CCITT verification matching src/lib/ai-priority.ts & ESP32 firmware
function computeCrc16Hex(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

test("CRC-16/CCITT matches standard test vector '123456789' -> 29B1", () => {
  assert.equal(computeCrc16Hex("123456789"), "29B1");
});

test("CRC-16/CCITT produces 4-char uppercase hex for LoRa packet payloads", () => {
  const payload = "EVT-1001|NODE-A-TX-01|13.0827|80.2707|FLOOD_RESCUE";
  const crc = computeCrc16Hex(payload);
  assert.match(crc, /^[0-9A-F]{4}$/);
  assert.equal(crc, computeCrc16Hex(payload));
  assert.notEqual(crc, computeCrc16Hex(payload + "!"));
});

test("Bilingual Tamil/English SOS templates exist and contain both languages", () => {
  const src = readFileSync(resolve(root, "src/lib/sos-templates.ts"), "utf8");
  assert.match(src, /tpl-flood-rising/);
  assert.match(src, /tpl-medical-critical/);
  assert.match(src, /tpl-cyclone-shelter/);
  assert.match(src, /tpl-landslide-collapse/);
  assert.match(src, /en:/);
  assert.match(src, /ta:/);
  assert.match(src, /வெள்ளம்/);
});

test("Explainable AI priority module exports required functions and Tamil keywords", () => {
  const src = readFileSync(resolve(root, "src/lib/ai-priority.ts"), "utf8");
  assert.match(src, /export function suggestCategoryFromText/);
  assert.match(src, /export function computeExplainablePriority/);
  assert.match(src, /export function computeCrc16Hex/);
  assert.match(src, /humanReviewRequired:\s*true/);
  assert.match(src, /நிலச்சரிவு/);
});

test("Required Next.js config files exist for deployment", () => {
  const postcss = readFileSync(resolve(root, "postcss.config.mjs"), "utf8");
  const eslintCfg = readFileSync(resolve(root, "eslint.config.mjs"), "utf8");
  assert.match(postcss, /tailwindcss/);
  assert.match(postcss, /autoprefixer/);
  assert.match(eslintCfg, /next\/core-web-vitals/);
});
