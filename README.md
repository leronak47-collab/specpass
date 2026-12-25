# SpecPass — Open-Source AS9102 FAI & Verified Quality Passport

> **Vanta + Plaid for Manufacturing Supply Chains.**  
> Automate AS9102 Rev C First Article Inspection (FAI) & PPAP documentation with a Cross-Model Verification Loop and mint tamper-evident **Verified Quality Passports** for OEM buyers.

## Architecture (Phase 1 + Phase 2 Roadmap)
- **Single-Player Open-Source Wedge (Free / MIT):** Ingests CMM CSVs, drawings, and Mill Test Certs (MTCs) → runs a deterministic GD&T tolerance gate + Cross-Model Verification Loop (`src/verifier.js`).
- **Cryptographic Quality Passport:** Generates a shareable OEM buyer link with a SHA-256 pack digest covering material heat lot + dimensional conformance.
- **ROCKETS Persistent QA Agents (`src/rockets.js`):** Background quality agents assigned ongoing responsibilities (pre-ship audit, MTC expiration watchdog, CBAM carbon tracking) that stay quiet on 100% pass and escalate only on exception.
- **Phase 2 — Signed MCP Hardware Bridge:** Plug-in edge box for legacy CMMs/CNCs (Zeiss, Haas, Mitutoyo) to stream signed measurements directly into AS9102 Form 3.

## Quickstart (Zero External Dependencies · Node 22+)
```bash
npm test
npm start
```

### Enable Live Cross-Model Verification (Optional)
```bash
export ANTHROPIC_API_KEY="sk-ant-..."
export GEMINI_API_KEY="AIza..."
npm start
```

## API Endpoints
- `GET /health` — Health check
- `POST /api/verify` — Run GD&T + cross-model verification on a job JSON or raw CSV
- `POST /api/passport/mint` — Mint a SHA-256 Verified Quality Passport
- `GET /api/passport/:id` — Retrieve a minted passport
- `POST /api/rockets/run` — Execute a ROCKETS persistent QA agent against a job
