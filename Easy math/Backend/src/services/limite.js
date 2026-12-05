import { config } from "../config.js";
import { parseSolution } from "./solution-parser.js";

function solverHeaders() {
  const headers = { "Content-Type": "application/json" };
  if (config.solverApiKey) {
    headers.Authorization = `Bearer ${config.solverApiKey}`;
  }
  if (config.solverBaseUrl.includes("openrouter.ai")) {
    headers["HTTP-Referer"] = "https://easy-math-six.vercel.app";
    headers["X-Title"] = "Easy Math";
  }
  return headers;
}

export async function checkLimiteHealth() {
  if (!config.solverBaseUrl || !config.solverApiKey || !config.solverModel) {
    throw new Error("Cloud math solver is not configured.");
  }
  return { ok: true, status: 200, provider: "cloud" };
}

export async function solveWithLimite(problem, { onPartialDraft } = {}) {
  if (!config.solverBaseUrl || !config.solverApiKey || !config.solverModel) {
    const unavailable = new Error("Cloud math solver is not configured.");
    unavailable.status = 503;
    throw unavailable;
  }

  const startedAt = Date.now();
  console.log(`[MathMind][CloudSolver] Streaming problem to ${config.solverModel}...`);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(new Error("timeout")), config.solverTimeoutMs);

  let response;
  try {
    response = await fetch(`${config.solverBaseUrl}/chat/completions`, {
      method: "POST",
      headers: solverHeaders(),
      body: JSON.stringify({
        model: config.solverModel,
        messages: [
          {
            role: "system",
            content: [
              "You are the MathMind Cloud Math Solver.",
              "Solve the problem step by step using clear mathematical notation and LaTeX.",
              "Put your final answer inside \\boxed{...}.",
            ].join(" "),
          },
          { role: "user", content: problem },
        ],
        max_tokens: 4000,
        temperature: 0.3,
        stream: true,
      }),
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timeoutId);
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      const timeout = new Error("The cloud math solver timed out.");
      timeout.status = 504;
      throw timeout;
    }
    const unavailable = new Error("Could not reach the cloud math solver.");
    unavailable.status = 503;
    throw unavailable;
  }

  if (!response.ok) {
    clearTimeout(timeoutId);
    const errBody = await response.text().catch(() => "");
    console.error(`[MathMind][CloudSolver] HTTP ${response.status}:`, errBody.slice(0, 300));
    const unavailable = new Error(`The cloud math solver returned ${response.status}.`);
    unavailable.status = 502;
    throw unavailable;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";
  let finishReason = null;
  let model = config.solverModel;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const data = trimmed.slice(5).trim();
        if (data === "[DONE]") break;
        try {
          const parsed = JSON.parse(data);
          if (parsed.model) model = parsed.model;
          const delta = parsed?.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta.length > 0) {
            content += delta;
          }
          if (parsed?.choices?.[0]?.finish_reason) {
            finishReason = parsed.choices[0].finish_reason;
          }
        } catch {
          // Ignore partial SSE JSON chunks.
        }
      }
    }
  } finally {
    clearTimeout(timeoutId);
  }

  if (!content.trim()) {
    const invalid = new Error("The cloud math solver returned an empty response.");
    invalid.status = 502;
    throw invalid;
  }

  console.log(
    `[MathMind][CloudSolver] Completed in ${((Date.now() - startedAt) / 1000).toFixed(2)}s (finish_reason=${finishReason || "stop"}).`,
  );

  const clipped = finishReason === "length" && !content.includes("\\boxed{");
  if (clipped && onPartialDraft) {
    await onPartialDraft({
      part1Text: content.trim().slice(-4000),
      lastEquation: "",
      recoveryStrategy: "strategy_b",
    }).catch(() => {});
  }

  return {
    solution: parseSolution(content),
    model,
    reasoningAvailable: content.includes("<think>"),
    clipped,
    recoveryStrategy: clipped ? "strategy_b" : "none",
    part1Text: clipped ? content.trim().slice(-4000) : "",
    lastEquation: "",
    part2Text: "",
  };
}
