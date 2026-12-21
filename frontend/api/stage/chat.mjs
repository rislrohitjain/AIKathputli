import {
  GESTURE_PROMPTS,
  HARDIK_SYSTEM_PROMPT,
  LANGUAGE_RULES,
  fetchOllamaTags,
  resolveModelName,
  resolveOllamaConnection,
} from "../_shared/hardik.mjs";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const cue = (body.gesture_cue || "chat").toString().trim().toLowerCase();
  const userText = (body.text || "").toString().trim();
  const lang = LANGUAGE_RULES[body.language] ? body.language : "hindi";
  const history = Array.isArray(body.history) ? body.history.slice(-4) : [];

  const { baseUrl, apiKey, defaultModel } = resolveOllamaConnection(req.headers, body);
  if (!baseUrl) {
    return res.status(200).json({
      ollama_connected: false,
      model_used: defaultModel,
      latency_ms: 0,
      response: "",
      reason: "Set OLLAMA_API_KEY / OLLAMA_BASE_URL on Vercel or connect your live Ollama URL in the UI.",
    });
  }

  const tags = await fetchOllamaTags(baseUrl, apiKey);
  const resolvedModel = resolveModelName(defaultModel, tags.models);
  const userPrompt =
    userText && cue !== "chat"
      ? `[Gesture: ${cue}] ${userText}`
      : userText || GESTURE_PROMPTS[cue] || "अतिथि की बात का 1-2 छोटे वाक्यों में सीधा उत्तर दें।";

  const antiRepeatNote = history.length
    ? "Context: The show is already underway; do NOT welcome the guest again."
    : "";
  const systemPrompt = `${HARDIK_SYSTEM_PROMPT}\n\n${LANGUAGE_RULES[lang]}\n${antiRepeatNote}`.trim();

  const startedAt = Date.now();
  const reqHeaders = { "Content-Type": "application/json" };
  if (apiKey) {
    reqHeaders.Authorization = `Bearer ${apiKey}`;
  }

  try {
    const resp = await fetch(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: reqHeaders,
      body: JSON.stringify({
        model: resolvedModel,
        stream: false,
        options: { temperature: 0.7 },
        messages: [
          { role: "system", content: systemPrompt },
          ...history,
          { role: "user", content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => "");
      return res.status(200).json({
        ollama_connected: false,
        model_used: resolvedModel,
        latency_ms: Date.now() - startedAt,
        response: "",
        reason: `Ollama HTTP ${resp.status}: ${errText.slice(0, 160)}`,
      });
    }

    const payload = await resp.json();
    const content = (payload?.message?.content || payload?.response || "").trim();
    return res.status(200).json({
      ollama_connected: true,
      model_used: resolvedModel,
      latency_ms: Date.now() - startedAt,
      response: content,
    });
  } catch (err) {
    return res.status(200).json({
      ollama_connected: false,
      model_used: resolvedModel,
      latency_ms: Date.now() - startedAt,
      response: "",
      reason: err?.message || "Ollama request failed",
    });
  }
}
