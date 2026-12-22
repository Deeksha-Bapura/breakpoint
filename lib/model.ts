import "server-only";

export interface Provider {
  model: string;
  /** Returns the model's raw text, or throws. */
  ask: (system: string, user: string, schema: object) => Promise<string>;
}

async function post(url: string, headers: Record<string, string>, body: object) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`Model request failed with status ${response.status}: ${detail}`);
  }
  return response.json();
}

function claude(apiKey: string): Provider {
  const model = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
  return {
    model,
    async ask(system, user, schema) {
      const data = await post(
        "https://api.anthropic.com/v1/messages",
        { "x-api-key": apiKey, "anthropic-version": "2026-10-21" },
        {
          model,
          max_tokens: 2000,
          system,
          messages: [{ role: "user", content: user }],
          output_config: { format: { type: "json_schema", schema } },
        },
      );
      if (data.stop_reason !== "end_turn") throw new Error(`Model stopped early: ${data.stop_reason}`);
      return data.content.find((block: { type: string }) => block.type === "text")?.text ?? "";
    },
  };
}

function groq(apiKey: string): Provider {
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
  return {
    model,
    async ask(system, user, schema) {
      const data = await post(
        "https://api.groq.com/openai/v1/chat/completions",
        { authorization: `Bearer ${apiKey}` },
        {
          model,
          // Includes the model's own reasoning. Stays well under the free plan's per-minute token limit.
          max_completion_tokens: 3000,
          messages: [{ role: "system", content: system }, { role: "user", content: user }],
          response_format: { type: "json_schema", json_schema: { name: "critique", strict: true, schema } },
        },
      );
      const choice = data.choices?.[0];
      if (choice?.finish_reason !== "stop") throw new Error(`Model stopped early: ${choice?.finish_reason ?? "no answer"}`);
      return choice.message?.content ?? "";
    },
  };
}

/** Uses whichever key is set. Null means no AI, so the caller falls back to rules. */
export function getProvider(): Provider | null {
  if (process.env.GROQ_API_KEY) return groq(process.env.GROQ_API_KEY);
  if (process.env.ANTHROPIC_API_KEY) return claude(process.env.ANTHROPIC_API_KEY);
  return null;
}
