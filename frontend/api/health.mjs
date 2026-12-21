import { fetchOllamaTags, resolveOllamaConnection } from "./_shared/hardik.mjs";

export default async function handler(req, res) {
  const { baseUrl, apiKey, defaultModel } = resolveOllamaConnection(req.headers);
  const live = await fetchOllamaTags(baseUrl, apiKey);
  const cloudCatalog = await fetchOllamaTags("https://ollama.com");

  res.status(200).json({
    status: live.connected ? "ok" : "degraded",
    environment: "vercel",
    postgres_connected: false,
    postgres_port: 5432,
    ollama_connected: live.connected,
    ollama_endpoint_configured: Boolean(baseUrl),
    active_model: defaultModel,
    models_count: live.models.length,
    ollama_cloud_catalog_count: cloudCatalog.models.length,
  });
}
