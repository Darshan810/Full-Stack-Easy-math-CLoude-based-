import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: Number.parseInt(process.env.PORT ?? "3000", 10),
  mongoUri: process.env.MONGODB_URI ?? "",

  // Cloud Orchestrator (Vision, Normalization, Final Review)
  cloudBaseUrl: (process.env.CLOUD_MODEL_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/$/, ""),
  cloudApiKey: process.env.CLOUD_MODEL_API_KEY || process.env.OPENAI_API_KEY || "",
  cloudModel: process.env.CLOUD_MODEL_NAME || "nvidia/nemotron-3.5-super-vl:free",
  cloudTimeoutMs: Number.parseInt(process.env.CLOUD_MODEL_TIMEOUT_MS ?? "120000", 10),

  // Cloud Math Solver
  solverBaseUrl: (process.env.SOLVER_BASE_URL || process.env.CLOUD_MODEL_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/$/, ""),
  solverApiKey: process.env.SOLVER_API_KEY || process.env.CLOUD_MODEL_API_KEY || process.env.OPENAI_API_KEY || "",
  solverModel: process.env.SOLVER_MODEL || "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  solverTimeoutMs: Number.parseInt(process.env.SOLVER_TIMEOUT_MS ?? "120000", 10),

  // Optional FastAPI SymPy Sidecar & Tavily Web Search
  sympyBaseUrl: (process.env.SYMPY_BASE_URL ?? "http://127.0.0.1:8001").replace(/\/$/, ""),
  tavilyApiKey: process.env.TAVILY_API_KEY ?? "",
  webSearchTimeoutMs: Number.parseInt(process.env.WEB_SEARCH_TIMEOUT_MS ?? "20000", 10),
  ocrConfirmationThreshold: Number.parseFloat(process.env.OCR_CONFIRMATION_THRESHOLD ?? "0.75"),

  allowedOrigins: new Set(
    (process.env.FRONTEND_ORIGINS ?? "http://localhost:5173,http://127.0.0.1:5173")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  ),
};
