# HandoffSec — AI-Powered Cybercrime & Digital Grievance Management System

> **Self-help first, intelligent reporting second, and accountable escalation third.**

HandoffSec is a MERN-stack hackathon MVP combining a plain-language **Citizen User Portal** with a cybersecurity SaaS **Admin / Authority Dashboard**.

## Quick Start

### Prerequisites
- Node.js 18+ (tested on Node v22)
- MongoDB running locally on `mongodb://127.0.0.1:27017/handoffsec` (or set `MONGO_URI` in `server/.env`)

### 1. Start the Backend API (`server/`)
```bash
cd server
npm install
# Optional: copy .env.example to .env and add API keys if desired
npm run dev
```
On first boot, the server automatically seeds MongoDB with:
- 2 demo accounts + 1 additional citizen account
- **1,250 complaints** matching the prototype platform breakdown (`Meta: 450`, `Telegram: 320`, `Google: 210`, `WhatsApp: 180`, `Others: 90`), including curated rich cases `CMP001`–`CMP012`
- **8 Self-Help Knowledge Base guides** covering all 6 categories
- **4 Security Advisories**, platform response deadline configurations, escalation history proofs, and audit logs

API runs at `http://localhost:5000`. To reset and re-seed: `npm run seed`.

### 2. Start the Frontend (`handoffsec/`)
```bash
cd handoffsec
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` requests automatically to `http://localhost:5000`.

## Demo Credentials

Quick-fill buttons are also available directly on the Sign In page:

| Role | Email | Password |
|---|---|---|
| Citizen Portal | `citizen@handoffsec.demo` | `Citizen@123` |
| Admin Console | `admin@handoffsec.demo` | `Admin@123` |

## Optional Live Integrations (`server/.env`)

The MVP works **100% out of the box** without external API keys. Configure any of these to switch to live services:

- **AI Assistant:** Set `GEMINI_API_KEY` or `OPENAI_API_KEY` (otherwise uses the built-in Smart Complaint Engine).
- **VirusTotal API v3:** Set `VIRUSTOTAL_API_KEY` (otherwise uses a clearly labeled safe heuristic demo engine that never visits suspicious URLs).
- **Email Escalation (SMTP):** Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (otherwise uses Nodemailer's `jsonTransport` to generate RFC-2822 messages and record dispatch proofs).

## Key Features Built

### Citizen User Portal
- **Home:** Three primary actions (*Report a Problem*, *Find a Solution*, *Track My Complaint*), trending issues, and recent advisories.
- **AI Complaint Assistant:** Conversational intake, clarifying follow-ups, **self-help-first** recovery suggestions, inline VirusTotal URL scanning, editable structured complaint draft, private evidence upload (max 5 MB, PNG/JPG/WEBP/PDF/TXT), and explicit escalation authorization.
- **Self-Help Knowledge Base:** Searchable guides with category pills, step-by-step instructions, official platform links, and *Problem Not Resolved? File a Complaint*.
- **Complaint Tracking:** 5-stage visual progress timeline, deadline display, VirusTotal report summary, public comments, and authorized escalation.

### Admin / Authority Dashboard
- **Overview:** 4 KPI cards, interactive Recharts **Platform-wise Bar Chart** (daily/weekly/monthly dropdown, date range filter, click any bar to filter complaints), Trending Problems ranked list with % change, and newsletter-style **Weekly Cybersecurity Report**.
- **All Complaints:** Search by complaint ID, multi-facet filters (platform, category, priority, status), sorting (date/priority), pagination, and detailed ticket management with internal notes.
- **Analytics:** Time-series area chart, status donut chart, priority breakdown, and JSON report export.
- **Threat Intelligence:** VirusTotal scanner (URL, domain, IP, file hash) + flagged submissions queue.
- **Escalations & Settings:** Dispatch proof tracking, configurable platform response deadlines, integration status, and administrator audit logs.

## Security Practices
- Password hashing with `bcryptjs` and JWT auth with role-based middleware (`requireAuth`, `requireAdmin`).
- Private evidence storage outside public static routes (downloaded only through authorized API endpoint).
- `helmet` security headers, `express-rate-limit`, Zod request validation, and CORS restrictions.
- Explicit user authorization required prior to external grievance submission/escalation.
- Audit logging for administrator actions and VirusTotal scans.
