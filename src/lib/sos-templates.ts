import type { AlertCategory, LanguageCode } from "@/types/resq";

export interface SosTemplate {
  id: string;
  category: AlertCategory;
  defaultSeverity: number;
  defaultPeople: number;
  label: Record<LanguageCode, string>;
  title: Record<LanguageCode, string>;
  description: Record<LanguageCode, string>;
  environmentalConditions: Record<LanguageCode, string>;
  hazardNotes: Record<LanguageCode, string>;
  shortSmsPayload: Record<LanguageCode, string>;
}

/**
 * Bilingual Tamil / English SOS emergency message templates.
 * Designed for low-bandwidth LoRa packets and fast one-tap operator or survivor reporting.
 */
export const SOS_TEMPLATES: SosTemplate[] = [
  {
    id: "tpl-flood-rising",
    category: "FLOOD_RESCUE",
    defaultSeverity: 5,
    defaultPeople: 4,
    label: {
      en: "Flood — Rising Water Rescue",
      ta: "வெள்ளம் — உயரும் நீர் மீட்பு",
    },
    title: {
      en: "Urgent flood rescue — rising water entering building",
      ta: "அவசர வெள்ள மீட்பு — கட்டிடத்திற்குள் நீர் உயர்கிறது",
    },
    description: {
      en: "Ground floor submerged. Family moved to upper level and needs boat evacuation immediately.",
      ta: "தரைத்தளம் நீரில் மூழ்கியுள்ளது. குடும்பத்தினர் மேல் தளத்திற்கு சென்றுள்ளனர்; உடனடி படகு மீட்பு தேவை.",
    },
    environmentalConditions: {
      en: "Heavy rain, rising water, low visibility night",
      ta: "கனமழை, உயரும் வெள்ள நீர், குறைந்த வெளிச்சம்",
    },
    hazardNotes: {
      en: "Elderly resident and child present; electrical hazard nearby",
      ta: "முதியவர் மற்றும் குழந்தை உள்ளனர்; மின்சார ஆபத்து உள்ளது",
    },
    shortSmsPayload: {
      en: "SOS|FLOOD|BOAT_NEEDED|HIGH_WATER",
      ta: "அவசரம்|வெள்ளம்|படகு_தேவை|நீர்_உயர்வு",
    },
  },
  {
    id: "tpl-medical-critical",
    category: "MEDICAL",
    defaultSeverity: 5,
    defaultPeople: 1,
    label: {
      en: "Medical — Critical Patient / Oxygen",
      ta: "மருத்துவம் — அவசர நோயாளி / ஆக்சிஜன்",
    },
    title: {
      en: "Medical emergency — patient requires urgent oxygen and EMS",
      ta: "மருத்துவ அவசரம் — நோயாளிக்கு உடனடி ஆக்சிஜன் மற்றும் ஆம்புலன்ஸ் தேவை",
    },
    description: {
      en: "Patient experiencing severe breathing distress; portable oxygen supply nearly depleted.",
      ta: "நோயாளிக்கு கடுமையான மூச்சுத்திணறல்; கையிருப்பு ஆக்சிஜன் முடியப்போகிறது.",
    },
    environmentalConditions: {
      en: "Power outage, flooded access road",
      ta: "மின்வெட்டு, அணுகு சாலை நீரில் மூழ்கியுள்ளது",
    },
    hazardNotes: {
      en: "Oxygen dependency, elderly patient",
      ta: "ஆக்சிஜன் சார்பு, முதிய நோயாளி",
    },
    shortSmsPayload: {
      en: "SOS|MEDICAL|OXYGEN_EMS_URGENT",
      ta: "அவசரம்|மருத்துவம்|ஆக்சிஜன்_உடனடி",
    },
  },
  {
    id: "tpl-cyclone-shelter",
    category: "TRAPPED",
    defaultSeverity: 4,
    defaultPeople: 6,
    label: {
      en: "Cyclone — Roof / Fallen Tree Blockage",
      ta: "புயல் — கூரை சேதம் / மரம் விழுந்து அடைப்பு",
    },
    title: {
      en: "Cyclone damage — residents trapped by fallen tree and debris",
      ta: "புயல் சேதம் — மரம் மற்றும் இடிபாடுகளால் மக்கள் சிக்கியுள்ளனர்",
    },
    description: {
      en: "High wind tore off roof sheeting and blocked exit door with fallen electric pole and branches.",
      ta: "பலத்த காற்றால் கூரை தகடு பறந்து, மின்கம்பம் மற்றும் மரக்கிளைகளால் வெளியேறும் வழி அடைக்கப்பட்டுள்ளது.",
    },
    environmentalConditions: {
      en: "Storm winds, heavy rain, power outage",
      ta: "புயல் காற்று, கனமழை, மின்வெட்டு",
    },
    hazardNotes: {
      en: "Electric wire down near entrance; trapped family",
      ta: "வாயில் அருகே மின் கம்பி விழுந்துள்ளது; குடும்பம் சிக்கியுள்ளது",
    },
    shortSmsPayload: {
      en: "SOS|CYCLONE|TRAPPED_DEBRIS",
      ta: "அவசரம்|புயல்|சிக்கியுள்ளோம்",
    },
  },
  {
    id: "tpl-landslide-collapse",
    category: "STRUCTURAL_COLLAPSE",
    defaultSeverity: 5,
    defaultPeople: 5,
    label: {
      en: "Landslide — Slope / Structural Collapse",
      ta: "நிலச்சரிவு — மண் சரிவு / கட்டிட இடிபாடு",
    },
    title: {
      en: "Landslide collapse — hill road blocked, casualties suspected",
      ta: "நிலச்சரிவு — மலைச்சாலை அடைப்பு, காயம் ஏற்பட்டிருக்கலாம்",
    },
    description: {
      en: "Mud and boulders slid onto lower dwellings after continuous rainfall. Request SAR team and heavy clearing gear.",
      ta: "தொடர் மழையால் மண் மற்றும் பாறைகள் வீடுகளின் மீது சரிந்துள்ளன. மீட்புக் குழு மற்றும் அகற்றும் கருவிகள் தேவை.",
    },
    environmentalConditions: {
      en: "Continuous rain, unstable slope, mudflow",
      ta: "தொடர் மழை, நிலையற்ற சரிவு, சேறு சரிவு",
    },
    hazardNotes: {
      en: "Collapse risk, trapped persons, possible bleeding injuries",
      ta: "மேலும் சரிவு அபாயம், சிக்கியவர்கள், காயமடைந்திருக்கலாம்",
    },
    shortSmsPayload: {
      en: "SOS|LANDSLIDE|SAR_REQUIRED",
      ta: "அவசரம்|நிலச்சரிவு|மீட்பு_தேவை",
    },
  },
  {
    id: "tpl-fire-gas",
    category: "FIRE",
    defaultSeverity: 5,
    defaultPeople: 3,
    label: {
      en: "Fire / Gas Leak Hazard",
      ta: "தீ / எரிவாயு கசிவு ஆபத்து",
    },
    title: {
      en: "Active fire and suspected gas leak inside shelter",
      ta: "முகாமிற்குள் தீ மற்றும் எரிவாயு கசிவு அபாயம்",
    },
    description: {
      en: "Smoke spreading rapidly from utility room. Evacuating occupants and requesting fire/hazmat response.",
      ta: "அறையில் இருந்து புகை வேகமாக பரவுகிறது. மக்கள் வெளியேற்றப்படுகிறார்கள்; தீயணைப்புப் படை தேவை.",
    },
    environmentalConditions: {
      en: "Dense smoke, power outage",
      ta: "கடும் புகை, மின்வெட்டு",
    },
    hazardNotes: {
      en: "Fire and gas leak risk, child present",
      ta: "தீ மற்றும் எரிவாயு கசிவு ஆபத்து, குழந்தை உள்ளனர்",
    },
    shortSmsPayload: {
      en: "SOS|FIRE|GAS_LEAK|EVAC",
      ta: "அவசரம்|தீ|எரிவாயு_கசிவு",
    },
  },
  {
    id: "tpl-supplies-water",
    category: "SUPPLIES",
    defaultSeverity: 2,
    defaultPeople: 12,
    label: {
      en: "Relief Supplies — Drinking Water & Food",
      ta: "நிவாரணப் பொருட்கள் — குடிநீர் & உணவு",
    },
    title: {
      en: "Relief camp needs drinking water, baby food, and first-aid kit",
      ta: "நிவாரண முகாமிற்கு குடிநீர், குழந்தை உணவு மற்றும் முதலுதவி பெட்டி தேவை",
    },
    description: {
      en: "Shelter housing 12 displaced residents is safe but low on clean drinking water, batteries, and essential medicine.",
      ta: "12 பேர் தங்கியுள்ள முகாம் பாதுகாப்பாக உள்ளது; ஆனால் குடிநீர், மின்கலன்கள் மற்றும் மருந்துகள் குறைவாக உள்ளன.",
    },
    environmentalConditions: {
      en: "Road partially flooded",
      ta: "சாலை ஓரளவு நீரில் மூழ்கியுள்ளது",
    },
    hazardNotes: {
      en: "Infant and elderly supplies needed",
      ta: "கைக்குழந்தை மற்றும் முதியோர் மருந்துகள் தேவை",
    },
    shortSmsPayload: {
      en: "SOS|SUPPLIES|WATER_FOOD_MED",
      ta: "உதவி|நிவாரணம்|நீர்_உணவு_மருந்து",
    },
  },
];

export function getSosTemplateById(id: string): SosTemplate | undefined {
  return SOS_TEMPLATES.find((t) => t.id === id);
}
