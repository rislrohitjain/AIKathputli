export type HeritageCity = "Jaipur" | "Udaipur" | "Jodhpur";

export type HeritageStageKey =
  | "live-stage"
  | "micro-gesture"
  | "museum"
  | "script-theatre"
  | "group-ghoomar"
  | "marwar-lore"
  | "royal-theme"
  | "quick-demo"
  | "string-lab"
  | "telemetry-spotlight";

export interface HeritageStage {
  id: number;
  key: HeritageStageKey;
  nameEn: string;
  nameHi: string;
  city: HeritageCity;
  cityHi: string;
  specialtyHi: string;
  implementationTitle: string;
  implementationDesc: string;
  themeGradient: string;
  accentHex: string;
  stringStiffness: number;
  damping: number;
  headTiltSensitivity: number;
  enableBeatSync?: boolean;
  enableMicroGesture?: boolean;
  showMuseumPanel?: boolean;
  enableTheatreMode?: boolean;
  enableGroupSync?: boolean;
  royalGoldTheme?: boolean;
  enableQuickDemo?: boolean;
  showStringLab?: boolean;
  showTelemetryHUD?: boolean;
  ollamaPreset?: string;
}

export const HERITAGE_STAGES: HeritageStage[] = [
  {
    id: 1,
    key: "live-stage",
    nameEn: "Chokhi Dhani",
    nameHi: "चोखी ढाणी",
    city: "Jaipur",
    cityHi: "जयपुर",
    specialtyHi: "पारंपरिक माहौल, लाइव लोक संगीत और लयबद्ध सिर/हाथ की हरकतें",
    implementationTitle: "Live Stage Mode",
    implementationDesc:
      "Beat-driven head tilt & folk rhythm animation with vibrant village courtyard ambience.",
    themeGradient: "from-amber-950/80 via-[#38121E]/90 to-[#240C14]",
    accentHex: "#F59E0B",
    stringStiffness: 0.14,
    damping: 14,
    headTiltSensitivity: 1.2,
    enableBeatSync: true,
  },
  {
    id: 2,
    key: "micro-gesture",
    nameEn: "Bagore Ki Haveli",
    nameHi: "बागोर की हवेली",
    city: "Udaipur",
    cityHi: "उदयपुर",
    specialtyHi: "'धरोहर' शो — गर्दन और हाव-भाव का बेहद बारीक नियंत्रण",
    implementationTitle: "Fine Micro-Gesture Rigging",
    implementationDesc:
      "High-sensitivity MediaPipe Hands finger tracking for lifelike neck, eye, and head tilt.",
    themeGradient: "from-indigo-950/80 via-[#38121E]/90 to-slate-950",
    accentHex: "#38BDF8",
    stringStiffness: 0.22,
    damping: 18,
    headTiltSensitivity: 1.8,
    enableMicroGesture: true,
  },
  {
    id: 3,
    key: "museum",
    nameEn: "Bhartiya Lok Kala Mandal",
    nameHi: "भारतीय लोक कला मंडल",
    city: "Udaipur",
    cityHi: "उदयपुर",
    specialtyHi: "कठपुतली संग्रहालय और संरक्षण (इतिहास व प्रकार)",
    implementationTitle: "Digital Kathputli Museum & Learning Hub",
    implementationDesc:
      "Interactive gallery showing Raja, Rani, Horseman & Snake Charmer models, joint diagrams & history.",
    themeGradient: "from-stone-900/90 via-[#38121E]/85 to-[#1F0810]",
    accentHex: "#FBBF24",
    stringStiffness: 0.15,
    damping: 16,
    headTiltSensitivity: 1.0,
    showMuseumPanel: true,
  },
  {
    id: 4,
    key: "script-theatre",
    nameEn: "Jawahar Kala Kendra",
    nameHi: "जवाहर कला केंद्र",
    city: "Jaipur",
    cityHi: "जयपुर",
    specialtyHi: "ओपन-एयर थिएटर और आधुनिक नाट्य मंचन (Puppet Theatre)",
    implementationTitle: "AI Script-to-Theatre Stage",
    implementationDesc:
      "Auto-loads an Ollama prompt preset to generate a 50–100 word dialogue for stage puppets.",
    themeGradient: "from-rose-950/85 via-[#38121E]/90 to-slate-950",
    accentHex: "#FB7185",
    stringStiffness: 0.16,
    damping: 16,
    headTiltSensitivity: 1.1,
    enableTheatreMode: true,
    ollamaPreset:
      "Write a 70-word Rajasthani folk theatre dialogue between 2 puppets (Raja & Rani) for a stage show.",
  },
  {
    id: 5,
    key: "group-ghoomar",
    nameEn: "Shilpgram",
    nameHi: "शिल्पग्राम",
    city: "Udaipur",
    cityHi: "उदयपुर",
    specialtyHi: "ग्रामीण शिल्प, झोपड़ियाँ और उत्सव आधारित समूह नृत्य",
    implementationTitle: "Group Synchronization (Ghoomar Mode)",
    implementationDesc:
      "Multi-puppet synchronized canvas mode with spring damping and cloth swirl physics toggle.",
    themeGradient: "from-emerald-950/75 via-[#38121E]/90 to-slate-950",
    accentHex: "#34D399",
    stringStiffness: 0.12,
    damping: 12,
    headTiltSensitivity: 1.3,
    enableGroupSync: true,
    enableBeatSync: true,
  },
  {
    id: 6,
    key: "marwar-lore",
    nameEn: "Mehrangarh Fort",
    nameHi: "मेहरानगढ़ किला",
    city: "Jodhpur",
    cityHi: "जोधपुर",
    specialtyHi: "मारवाड़ की लोक कथाएँ और राजदरबार के दृश्य",
    implementationTitle: "Marwar & Folk Lore Presets",
    implementationDesc:
      "Royal court scene backdrop with dramatic Marwar storytelling Ollama prompt preset.",
    themeGradient: "from-sky-950/80 via-[#38121E]/90 to-slate-950",
    accentHex: "#60A5FA",
    stringStiffness: 0.18,
    damping: 17,
    headTiltSensitivity: 1.15,
    enableTheatreMode: true,
    ollamaPreset:
      "Tell a dramatic 60-word Marwar royal court story suitable for 3 Kathputli characters.",
  },
  {
    id: 7,
    key: "royal-theme",
    nameEn: "The City Palace",
    nameHi: "सिटी पैलेस",
    city: "Jaipur",
    cityHi: "जयपुर",
    specialtyHi: "शाही प्रांगण, वास्तुकला और शाही संगीत",
    implementationTitle: "Royal Heritage Theme",
    implementationDesc:
      "Premium dark/gold Jaipur architecture glassmorphism theme and ambient royal audio toggle.",
    themeGradient: "from-amber-900/75 via-[#4A1828]/90 to-[#240C14]",
    accentHex: "#FDE68A",
    stringStiffness: 0.19,
    damping: 17,
    headTiltSensitivity: 1.05,
    royalGoldTheme: true,
    enableBeatSync: true,
  },
  {
    id: 8,
    key: "quick-demo",
    nameEn: "Hawa Mahal",
    nameHi: "हवा महल",
    city: "Jaipur",
    cityHi: "जयपुर",
    specialtyHi: "कहानियों का सीधा, त्वरित और पर्यटक-अनुकूल प्रदर्शन",
    implementationTitle: "Quick Play / Guest Demo Mode",
    implementationDesc:
      "1-click 15-second automated mini-show with scripted head-nod, wave, and spin animations.",
    themeGradient: "from-pink-950/80 via-[#38121E]/90 to-[#240C14]",
    accentHex: "#F472B6",
    stringStiffness: 0.17,
    damping: 15,
    headTiltSensitivity: 1.25,
    enableQuickDemo: true,
  },
  {
    id: 9,
    key: "string-lab",
    nameEn: "Bapu Bazar",
    nameHi: "बापू बाज़ार",
    city: "Jaipur",
    cityHi: "जयपुर",
    specialtyHi: "हस्तनिर्मित कठपुतलियाँ और धागे बांधने की तकनीक",
    implementationTitle: "Interactive String-Binding Lab",
    implementationDesc:
      "Control sliders for string length, spring stiffness (0.05–0.35), damping & dress colors.",
    themeGradient: "from-orange-950/80 via-[#38121E]/90 to-slate-950",
    accentHex: "#FB923C",
    stringStiffness: 0.25,
    damping: 19,
    headTiltSensitivity: 1.4,
    showStringLab: true,
  },
  {
    id: 10,
    key: "telemetry-spotlight",
    nameEn: "Rajasthan International Center",
    nameHi: "राजस्थान इंटरनेशनल सेंटर",
    city: "Jaipur",
    cityHi: "जयपुर",
    specialtyHi: "आधुनिक लाइटिंग, स्टेज मैकेनिज़्म और टेक-आर्ट फ्यूज़न",
    implementationTitle: "Telemetry & Spotlight Controls",
    implementationDesc:
      "Dynamic stage spotlight toggle + live corner HUD showing FPS, stiffness, gestures & latency.",
    themeGradient: "from-slate-900/90 via-[#38121E]/85 to-slate-950",
    accentHex: "#2DD4BF",
    stringStiffness: 0.20,
    damping: 17,
    headTiltSensitivity: 1.2,
    showTelemetryHUD: true,
  },
];
