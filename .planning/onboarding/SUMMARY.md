# Onboarding Summary — HandoffSec

## Codebase Map
- `handoffsec/` — React + Vite + Tailwind CSS v4 client (`src/pages/`, `src/components/`, `src/layouts/`, `src/context/`, `src/services/`).
- `server/` — Express + MongoDB API (`config/`, `models/`, `middleware/`, `services/`, `routes/`, `uploads/`).

## Imported Sheet Data
- `server/config/directoryData.js` holds the exact 10 government/CERT-In cybercrime portals, 11 company/platform routes, and all 6 safety/usage guideline notes.
- Auto-seeded into the `supportdirectories` MongoDB collection via `server/config/migrateV2.js`.

## Recommended Next Commands
- Open `http://localhost:5173/` to explore the Citizen Portal, Community Threads, Support Directory, and Admin Console.
- Configure `GEMINI_API_KEY` / `OPENAI_API_KEY`, `VIRUSTOTAL_API_KEY`, or `SMTP_*` in `server/.env` to switch from built-in smart/simulated engines to live external services.
- Run `/gsd-plan-phase` when ready for production deployment hardening (e.g., upgrading `multer` to 2.x, cloud object storage, email verification flow).
