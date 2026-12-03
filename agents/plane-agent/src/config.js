export const config = {
  port: Number(process.env.PORT || 8095),
  authToken: process.env.AGENT_AUTH_TOKEN || "",
  deepinfra: {
    apiKey: process.env.DEEPINFRA_API_KEY || "",
    baseUrl: (process.env.DEEPINFRA_BASE_URL || "https://api.deepinfra.com/v1/openai").replace(/\/$/, ""),
    model: process.env.DEEPINFRA_REASONING_MODEL || "deepseek-ai/DeepSeek-V4.1-Flash",
  },
  plane: {
    baseUrl: (process.env.PLANE_BASE_URL || "").replace(/\/$/, ""),
    apiToken: process.env.PLANE_API_TOKEN || "",
    workspaceSlug: process.env.PLANE_WORKSPACE_SLUG || "",
  },
};

export function assertConfig() {
  const missing = [];
  if (!config.deepinfra.apiKey) missing.push("DEEPINFRA_API_KEY");
  if (!config.plane.baseUrl) missing.push("PLANE_BASE_URL");
  if (!config.plane.apiToken) missing.push("PLANE_API_TOKEN");
  if (!config.plane.workspaceSlug) missing.push("PLANE_WORKSPACE_SLUG");
  if (missing.length) throw new Error(`Missing required env: ${missing.join(", ")}`);
}
