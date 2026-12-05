import { config } from "../config.js";

export class WebSearchError extends Error {
  constructor(message, status = 503) {
    super(message);
    this.status = status;
  }
}

export async function searchSolutionEvidence(problem, draftSolution) {
  const query = `${problem} ${draftSolution?.finalAnswer ?? ""}`.replace(/\s+/g, " ").trim().slice(0, 400);

  if (!config.tavilyApiKey) {
    return {
      query,
      checkedAt: new Date().toISOString(),
      status: "no_results",
      sources: [],
    };
  }

  let response;
  try {
    response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.tavilyApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query,
        search_depth: "basic",
        max_results: 5,
        include_answer: false,
        include_raw_content: false,
      }),
      signal: AbortSignal.timeout(config.webSearchTimeoutMs),
    });
  } catch (error) {
    console.warn("Tavily web search error:", error?.message || error);
    return { query, checkedAt: new Date().toISOString(), status: "no_results", sources: [] };
  }

  if (!response.ok) {
    console.warn(`Tavily web search returned HTTP ${response.status}.`);
    return { query, checkedAt: new Date().toISOString(), status: "no_results", sources: [] };
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    return { query, checkedAt: new Date().toISOString(), status: "no_results", sources: [] };
  }

  const sources = Array.isArray(payload.results)
    ? payload.results
      .filter((item) => typeof item?.url === "string" && item.url.startsWith("https://"))
      .slice(0, 5)
      .map((item) => ({
        title: typeof item.title === "string" ? item.title.slice(0, 240) : "Search result",
        url: item.url,
        snippet: typeof item.content === "string" ? item.content.slice(0, 1_200) : "",
      }))
    : [];

  return {
    query,
    checkedAt: new Date().toISOString(),
    status: sources.length ? "searched" : "no_results",
    sources,
  };
}
