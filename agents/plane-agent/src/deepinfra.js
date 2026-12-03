import { config } from "./config.js";

export async function chat(messages, { temperature = 0.2, maxTokens = 700, json = false } = {}) {
  if (!config.deepinfra.apiKey) throw new Error("DEEPINFRA_API_KEY not set");
  const body = {
    model: config.deepinfra.model,
    messages,
    temperature,
    max_tokens: maxTokens,
  };
  if (json) body.response_format = { type: "json_object" };
  const res = await fetch(`${config.deepinfra.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.deepinfra.apiKey}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`DeepInfra ${res.status}: ${text.slice(0, 300)}`);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new Error("DeepInfra returned no content");
  return content;
}
