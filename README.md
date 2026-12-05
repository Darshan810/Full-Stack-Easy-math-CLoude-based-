# Easy Math (Cloud Edition)

**This is a prototype project based on my real project (https://github.com/Darshan810/Full-Stack-Easy-math) which is pure Local model math solver**

100% Cloud-based full-stack AI math solver built with **React**, **Vite**, **KaTeX**, **Node.js / Express**, **FastAPI / SymPy**, and **MongoDB**—with zero local GPU or WSL2 dependencies.

## Cloud Architecture
- **Frontend (`Easy math/Frontend`):** React 19 + Vite + KaTeX + SSE streaming + 3-image Drag & Drop / Paste / Marker tool.
- **Backend (`Easy math/Backend`):** Node.js + Express + Mongoose + `mathjs` AST verification.
- **Cloud Orchestrator (Vision, Normalization, Review):** Configured via `CLOUD_MODEL_*` (default: `nvidia/nemotron-3.5-super-vl:free` on OpenRouter).
- **Cloud Math Solver (Step-by-Step Derivation):** Configured via `SOLVER_*` (default: `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` on OpenRouter).
- **Optional SymPy Sidecar (`Easy math/FastAPI`):** Python + FastAPI + SymPy (`:8001`) for symbolic verification.

## Quick Start
1. Copy `Easy math/Backend/.env.example` to `Easy math/Backend/.env` and set `MONGODB_URI`, `CLOUD_MODEL_API_KEY`, and `SOLVER_API_KEY`.
2. Start Backend:
   ```powershell
   cd "Easy math\Backend"; npm install; npm run dev
   ```
3. Start Frontend:
   ```powershell
   cd "Easy math\Frontend"; npm install; npm run dev
   ```
4. *(Optional)* Start SymPy sidecar:
   ```powershell
   powershell -ExecutionPolicy Bypass -File "Easy math\FastAPI\start_fastapi.ps1"
   ```

## License
The license is MIT derived from "https://github.com/Darshan810/Full-Stack-Easy-math". See [LICENSE](LICENSE).
