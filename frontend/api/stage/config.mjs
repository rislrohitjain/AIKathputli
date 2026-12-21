import { SAMPLE_QUIZZES, fetchOllamaTags, resolveOllamaConnection } from "../_shared/hardik.mjs";

export default async function handler(req, res) {
  const { baseUrl, apiKey, defaultModel } = resolveOllamaConnection(req.headers);
  const live = await fetchOllamaTags(baseUrl, apiKey);

  res.status(200).json({
    display_name: "Hardik",
    active_model: defaultModel,
    temperature: 0.7,
    ollama_connected: live.connected,
    quizzes: SAMPLE_QUIZZES,
  });
}
