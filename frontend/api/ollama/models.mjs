import { fetchOllamaTags, resolveOllamaConnection } from "../_shared/hardik.mjs";

export default async function handler(req, res) {
  const { baseUrl, apiKey } = resolveOllamaConnection(req.headers);
  if (baseUrl) {
    const live = await fetchOllamaTags(baseUrl, apiKey);
    if (live.connected && live.models.length) {
      return res.status(200).json(live.models);
    }
  }

  // Fallback to public Ollama Cloud model catalog so users can see & pick live models
  const catalog = await fetchOllamaTags("https://ollama.com");
  return res.status(200).json(catalog.models);
}
