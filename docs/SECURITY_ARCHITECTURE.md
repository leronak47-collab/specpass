# SpecPass Security — Minimal Day-1 Stack

Keep security lean: only run what protects against real Phase 1 failure modes.

## Active Now (Day 1)
1. **Deterministic Tolerance Gate (`src/verifier.js`):** LLMs never decide `PASS`/`FAIL`; hard numeric bounds enforce conformance.
2. **PDF Prompt-Injection Guard (`src/pdf_extractor.js`):** Flags suspicious override instructions inside uploaded supplier PDFs and forces human review.
3. **TruffleHog (`.github/workflows/security.yml`):** Blocks leaked API keys in git commits/PRs.
4. **Air-Gapped Local Mode (`Dockerfile`):** Runs 100% offline inside a shop's firewall for ITAR/CUI drawings.

## Deferred Until Triggered (Do Not Add Early)
| Tool | Only Add When... |
|------|------------------|
| **Infisical** | Team > 1 engineer sharing production API keys |
| **Semgrep / Trivy** | Repo adds third-party npm packages or deploys multi-tenant cloud |
| **PyRIT / Nuclei / Strix** | Public staging server is live with external users |
| **Comp AI** | First enterprise OEM contract requires SOC 2 Type I |
