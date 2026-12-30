/**
 * Server-only LLM client used by compile-time agents.
 * Imported exclusively from API routes / agent pipeline, never from the kernel
 * or from client components.
 */

export interface LlmConfig {
  provider: "groq" | "openai-compatible";
  baseUrl: string;
  apiKey: string;
  model: string;
  fastModel: string;
}

export function getLlmConfig(): LlmConfig | null {
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    return {
      provider: "groq",
      baseUrl: "https://api.groq.com/openai/v1",
      apiKey: groqKey,
      model: (process.env.GROQ_MODEL || "openai/gpt-oss-120b").trim(),
      fastModel: (process.env.GROQ_FAST_MODEL || "openai/gpt-oss-20b").trim(),
    };
  }
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    const model = (process.env.OPENAI_MODEL || "gpt-4.1-mini").trim();
    return {
      provider: "openai-compatible",
      baseUrl: (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, ""),
      apiKey: openaiKey,
      model,
      fastModel: (process.env.OPENAI_FAST_MODEL || model).trim(),
    };
  }
  return null;
}

export function llmStatus(): { configured: boolean; provider: string | null; model: string | null; fastModel: string | null } {
  const cfg = getLlmConfig();
  return cfg
    ? { configured: true, provider: cfg.provider, model: cfg.model, fastModel: cfg.fastModel }
    : { configured: false, provider: null, model: null, fastModel: null };
}

export class LlmError extends Error {
  constructor(
    message: string,
    public readonly code: "timeout" | "http" | "parse" | "config",
  ) {
    super(message);
    this.name = "LlmError";
  }
}

function stripFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/```$/i, "")
      .trim();
  }
  return trimmed;
}

function extractJson(text: string): unknown {
  const cleaned = stripFences(text);
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // fall through
      }
    }
    throw new LlmError("Model response was not valid JSON", "parse");
  }
}

export interface ChatJsonOptions {
  system: string;
  user: string;
  maxTokens?: number;
  timeoutMs?: number;
  temperature?: number;
  /** Prefer the provider's smaller/faster model (used by Scribe to stay inside free-tier TPM limits). */
  preferFast?: boolean;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Call an OpenAI-compatible chat completion endpoint and parse a JSON object.
 * On a 429 from the primary model, retries once on the fast model and then,
 * if needed, once more after the provider's Retry-After hint (capped at 6s).
 */
export async function chatJson<T = unknown>(opts: ChatJsonOptions): Promise<{ data: T; model: string; provider: string; rawText: string }> {
  const cfg = getLlmConfig();
  if (!cfg) throw new LlmError("No LLM provider configured", "config");
  const timeoutMs = opts.timeoutMs ?? 24_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs + 2000);
  const primary = opts.preferFast ? cfg.fastModel : cfg.model;
  const candidates = [primary];
  if (cfg.fastModel !== primary) candidates.push(cfg.fastModel);

  try {
    let lastError: LlmError | null = null;
    for (let i = 0; i < candidates.length; i++) {
      const model = candidates[i];
      const body: Record<string, unknown> = {
        model,
        messages: [
          { role: "system", content: opts.system },
          { role: "user", content: opts.user },
        ],
        response_format: { type: "json_object" },
        temperature: opts.temperature ?? 0.1,
        max_tokens: opts.maxTokens ?? 1800,
      };
      if (cfg.provider === "groq" && /gpt-oss|qwen/i.test(model)) body.reasoning_effort = "low";

      const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (res.ok) {
        const json = (await res.json()) as {
          model?: string;
          choices?: { message?: { content?: string | null } }[];
        };
        const rawText = json.choices?.[0]?.message?.content ?? "";
        if (!rawText.trim()) throw new LlmError("Provider returned an empty response", "parse");
        return { data: extractJson(rawText) as T, model: json.model || model, provider: cfg.provider, rawText };
      }

      const text = await res.text().catch(() => "");
      lastError = new LlmError(`Provider returned ${res.status}: ${text.slice(0, 200)}`, "http");
      if (res.status === 429 && i < candidates.length - 1) {
        continue;
      }
      if (res.status === 429) {
        const retryAfter = Number(res.headers.get("retry-after"));
        const waitMs = Math.min(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 3000, 6000);
        await sleep(waitMs);
        const retry = await fetch(`${cfg.baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${cfg.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        if (retry.ok) {
          const json = (await retry.json()) as { model?: string; choices?: { message?: { content?: string | null } }[] };
          const rawText = json.choices?.[0]?.message?.content ?? "";
          if (!rawText.trim()) throw new LlmError("Provider returned an empty response", "parse");
          return { data: extractJson(rawText) as T, model: json.model || model, provider: cfg.provider, rawText };
        }
        const retryText = await retry.text().catch(() => "");
        throw new LlmError(`Provider returned ${retry.status}: ${retryText.slice(0, 200)}`, "http");
      }
      throw lastError;
    }
    throw lastError ?? new LlmError("Provider request failed", "http");
  } catch (err) {
    if (err instanceof LlmError) throw err;
    if (err instanceof Error && err.name === "AbortError") throw new LlmError(`Provider timed out after ${timeoutMs}ms`, "timeout");
    throw new LlmError(err instanceof Error ? err.message : "Provider request failed", "http");
  } finally {
    clearTimeout(timer);
  }
}
