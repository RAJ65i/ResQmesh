/*
 * ResQMesh X — Node A secrets template
 * Copy this file to `secrets.h` in the same folder before compiling.
 * NEVER commit secrets.h to GitHub.
 */

#ifndef RESQ_NODE_A_SECRETS_H
#define RESQ_NODE_A_SECRETS_H

// REQUIRED: Set to a frequency and TX power legally permitted in your region
// under local telecom/radio regulations (e.g., consult WPC/FCC/ETSI rules).
// Example placeholder ONLY — do not leave as 0:
#define RESQ_LORA_FREQ_HZ   0UL   // <-- REPLACE WITH YOUR REGION'S PERMITTED HZ
#define RESQ_LORA_TX_POWER  14    // dBm (verify against regional ERP/EIRP limits)
#define RESQ_LORA_SYNC_WORD 0x34  // Private network sync word (must match Node B)

#define RESQ_NODE_ID        "NODE-A-TX-01"
#define RESQ_GATEWAY_ID     "NODE-B-GW-01"

#endif
