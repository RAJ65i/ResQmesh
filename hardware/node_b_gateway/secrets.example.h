/*
 * ResQMesh X — Node B Gateway secrets template
 * Copy this file to `secrets.h` in the same folder before compiling.
 * NEVER commit secrets.h to GitHub.
 */

#ifndef RESQ_NODE_B_SECRETS_H
#define RESQ_NODE_B_SECRETS_H

// REQUIRED: Match Node A frequency and stay within regional regulations!
#define RESQ_LORA_FREQ_HZ   0UL   // <-- REPLACE WITH YOUR REGION'S PERMITTED HZ
#define RESQ_LORA_TX_POWER  14
#define RESQ_LORA_SYNC_WORD 0x34

#define RESQ_GATEWAY_ID     "NODE-B-GW-01"

// Wi-Fi credentials for backhaul sync (when available)
#define WIFI_SSID           "YOUR_WIFI_SSID"
#define WIFI_PASSWORD       "YOUR_WIFI_PASSWORD"

// Deployed Vercel API endpoint & server-side gateway token
#define API_EVENTS_URL      "https://your-resqmesh-x.vercel.app/api/device/events"
#define RESQ_GATEWAY_TOKEN  "your-random-resq-gateway-token"

// REQUIRED: Root CA certificate PEM for HTTPS certificate validation (NO setInsecure()).
// Export your API host's issuing Root CA (e.g., ISRG Root X1 for Let's Encrypt / Vercel):
//   openssl s_client -showcerts -connect your-resqmesh-x.vercel.app:443 </dev/null
// Replace the placeholder below with the real PEM chain before compiling.
#define RESQ_ROOT_CA_CONFIGURED 0
static const char RESQ_ROOT_CA_PEM[] PROGMEM = R"EOF(
-----BEGIN CERTIFICATE-----
REPLACE_WITH_YOUR_TRUSTED_ROOT_CA_CERTIFICATE_PEM
-----END CERTIFICATE-----
)EOF";

#endif
