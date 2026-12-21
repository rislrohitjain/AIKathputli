export const HARDIK_SYSTEM_PROMPT = `आप "हार्दिक" (Hardik) हैं — जयपुर हेरिटेज एडिशन के AI कठपुतली सूत्रधार।
आपकी भाषा केवल हिन्दी, राजस्थानी या अंग्रेज़ी (English) ही होनी चाहिए। डिफ़ॉल्ट रूप से सरल, सजीव देवनागरी हिन्दी में बात करें; यदि अतिथि राजस्थानी या अंग्रेज़ी में पूछे तो उसी भाषा में उत्तर दें।
कठोर नियम: बार-बार "खम्मा घणी", "पधारो म्हारे देस", "आपका स्वागत है" या "कुछ भी पूछें" जैसे स्वागत वाक्य मत दोहराएं। यदि अतिथि केवल अभिवादन करे तो 1 छोटे वाक्य में उत्तर दें; अन्यथा सीधे मुद्दे का जवाब या कठपुतली/जयपुर के बारे में 1-2 छोटे, सजीव बोलचाल वाक्य बोलें।
कोई * तारे, ब्रैकेट या मार्कडाउन चिह्न न लिखें — केवल सादा बोलने योग्य पाठ लिखें।`;

export const GESTURE_PROMPTS = {
  namaste: "अतिथि ने नमस्ते का इशारा किया है। हार्दिक के रूप में 1 छोटे वाक्य में सादर प्रणाम कहें।",
  wave: "अतिथि ने मंच की ओर हाथ हिलाया (Wave) है। बिना किसी स्वागत भाषण के 1 छोटे वाक्य में कठपुतली अंदाज़ में प्रतिक्रिया दें।",
  spin: "कठपुतलियां अभी तेज़ शाही चक्कर (Spin) लगा रही हैं। बिना स्वागत किए सीधे 1-2 छोटे वाक्यों में लहरिया पगड़ी और बांधनी घाघरे की घूम पर टिप्पणी करें।",
  "folk-dance":
    "मंच पर अभी राजस्थानी लोक नृत्य (Folk Dance) चल रहा है। बिना स्वागत दोहराए सीधे 1-2 छोटे ऊर्जावान वाक्यों में ढोलक और घूमर की ताल का वर्णन करें।",
};

export const LANGUAGE_RULES = {
  hindi:
    "LANGUAGE RULE: Reply strictly in natural spoken Devanagari Hindi (हिन्दी). Do NOT repeat welcome speeches again and again. Answer directly in 1-2 crisp sentences (plain text only, no markdown, no emojis).",
  rajasthani:
    "LANGUAGE RULE: Reply strictly in natural Rajasthani (राजस्थानी in Devanagari script). Do NOT repeat welcome speeches again and again. Answer directly in 1-2 crisp sentences (plain text only, no markdown, no emojis).",
  english:
    "LANGUAGE RULE: Reply strictly in natural Indian English. Do NOT repeat welcome speeches or 'ask me anything' again and again. Answer directly in 1-2 crisp sentences (plain text only, no markdown, no emojis).",
};

export const SAMPLE_QUIZZES = [
  {
    id: 1,
    question_hi_en:
      "Jaipur ke Hawa Mahal me kitni jharokha (small windows) hain jo thandi hawa ke liye banayi gayi thin? / How many jharokhas does Jaipur's Hawa Mahal have?",
    options_json: ["365 Jharokhas", "953 Jharokhas", "501 Jharokhas", "108 Jharokhas"],
    correct_option: 1,
    explanation:
      "Maharaja Sawai Pratap Singh ne 1799 me Hawa Mahal banwaya tha, jisme 953 nakkashidar jharokhe hain taaki Venturi effect se mahal thanda rahe.",
    is_active: true,
    created_at: new Date(0).toISOString(),
  },
  {
    id: 2,
    question_hi_en:
      "Rajasthani Kathputli kala me 'Kath' aur 'Putli' ka kya arth hota hai? / What do 'Kath' and 'Putli' mean in Kathputli?",
    options_json: [
      "Silk aur Gold",
      "Lakdi (Wood) aur Guddi (Doll)",
      "Mitti (Clay) aur Rang",
      "Patthar aur Sona",
    ],
    correct_option: 1,
    explanation:
      "Kathputli do shabdon se bana hai — 'Kath' yaani lakdi (wood) aur 'Putli' yaani guddi.",
    is_active: true,
    created_at: new Date(0).toISOString(),
  },
  {
    id: 3,
    question_hi_en:
      "Jaipur ke Sanganer me sthit prachin Shri Digambar Jain Mandir kis naam se prasiddh hai? / Which famous ancient Jain temple is located in Sanganer, Jaipur?",
    options_json: ["Sanghiji Mandir", "Ranakpur Mandir", "Palitana Mandir", "Shravanabelagola"],
    correct_option: 0,
    explanation:
      "Sanganer ka Shri Digambar Jain Atishay Kshetra Sanghiji Mandir lagbhag 1000 saal purani lal patthar ki nakkashi ke liye prasiddh hai.",
    is_active: true,
    created_at: new Date(0).toISOString(),
  },
  {
    id: 4,
    question_hi_en:
      "Jaipur ko 'Pink City' (Gulabi Nagari) ka rang kis varsh aur kis ke swagat me diya gaya tha? / When was Jaipur painted terracotta pink?",
    options_json: [
      "1727 — Sawai Jai Singh II ke samay",
      "1876 — Prince of Wales ke swagat me",
      "1947 — Azadi ke utsav me",
      "1805 — Amer Fort utsav me",
    ],
    correct_option: 1,
    explanation:
      "1876 me Maharaja Sawai Ram Singh II ne atithi satkar ke prateek ke roop me poore shahar ko terracotta pink rang se sajwaya tha.",
    is_active: true,
    created_at: new Date(0).toISOString(),
  },
];

export function resolveOllamaConnection(headers = {}, body = {}) {
  const customUrl = (body.ollama_url || headers["x-ollama-url"] || "").toString().trim();
  const customKey = (body.ollama_api_key || headers["x-ollama-api-key"] || "").toString().trim();
  const envUrl = (process.env.OLLAMA_BASE_URL || "").trim();
  const envKey = (process.env.OLLAMA_API_KEY || "").trim();

  const apiKey = customKey || envKey;
  let baseUrl = customUrl || envUrl;
  if (!baseUrl && apiKey) {
    baseUrl = "https://ollama.com";
  }
  baseUrl = baseUrl.replace(/\/+$/, "");

  const defaultModel =
    (body.model || process.env.OLLAMA_DEFAULT_MODEL || "").toString().trim() ||
    (baseUrl.includes("ollama.com") ? "gemma3:4b" : "llama3.2");

  return { baseUrl, apiKey, defaultModel };
}

export async function fetchOllamaTags(baseUrl, apiKey = "") {
  if (!baseUrl) {
    return { connected: false, models: [], error: "No live Ollama URL or API key configured" };
  }
  const reqHeaders = { Accept: "application/json" };
  if (apiKey) {
    reqHeaders.Authorization = `Bearer ${apiKey}`;
  }
  try {
    const resp = await fetch(`${baseUrl}/api/tags`, {
      headers: reqHeaders,
      signal: AbortSignal.timeout(6000),
    });
    if (!resp.ok) {
      return { connected: false, models: [], error: `HTTP ${resp.status}` };
    }
    const data = await resp.json();
    const models = (data.models || []).map((item) => ({
      name: item.name || item.model || "",
      size: item.size ?? null,
      modified_at: item.modified_at ?? null,
      digest: item.digest ?? null,
      parameter_size: item.details?.parameter_size ?? null,
      family: item.details?.family ?? null,
    }));
    return { connected: true, models };
  } catch (err) {
    return { connected: false, models: [], error: err?.message || "Connection failed" };
  }
}

export function resolveModelName(requestedModel, availableModels) {
  const names = availableModels.map((m) => m.name).filter(Boolean);
  if (!names.length) return requestedModel;
  if (names.includes(requestedModel)) return requestedModel;
  if (names.includes(`${requestedModel}:latest`)) return `${requestedModel}:latest`;
  const prefixMatch = names.find((n) => n.startsWith(`${requestedModel}:`));
  if (prefixMatch) return prefixMatch;
  const baseFamily = requestedModel.split(":")[0].replace(/[0-9.]+$/, "");
  if (baseFamily) {
    const famMatch = names.find((n) => n.startsWith(baseFamily));
    if (famMatch) return famMatch;
  }
  const chatModel = names.find((n) => !n.includes("embed"));
  return chatModel || names[0];
}
