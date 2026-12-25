# SpecPass — Austin, TX Customer Discovery & First 5 Design Partners Kit

*Built for a 14-day founder sprint in Central Texas (Austin, Round Rock, Pflugerville, Hutto, Buda, Georgetown, Lago Vista).*

---

## 1. Strategic Rule #1: Sequence Your Targets Around ITAR
Because ITAR-controlled defense drawings cannot touch commercial cloud LLM APIs on Day 1:
- **Wave 1 (Days 1–5 — Commercial, Semi, EV, Robotics, ISO 9001 shops):** Fast close, zero ITAR friction. Pitch the **Free 2-hour FAI / CoC turnaround** + **Verified Quality Passport**.
- **Wave 2 (Days 6–14 — AS9100D / ITAR Aerospace shops):** Pitch the **100% Local / Air-Gapped Docker Mode** (`extractFromTextLocal` + zero cloud upload) + **1-click Net-Inspect CSV export**.

---

## 2. Verified Central Texas Target List (12 Shops)

### Wave 1 — Commercial / Semi / Tech-Forward (Call & Walk-In First)
1. **Wolfram Manufacturing** — 8505 Cross Park Dr, Austin, TX · `(512) 600-3220` *(ISO 9001, builds CNC efficiency tech — highest likelihood of loving AI + Phase 2 MCP)*
2. **Apparent Technologies, Inc.** — Austin, TX *(ISO 9001, semiconductor machining & high-purity welding — Samsung Taylor corridor, non-ITAR)*
3. **A.R. Machining** — 632 West Front St, Hutto, TX · `(512) 759-2003` *(ISO 9001, prototype & production CNC)*
4. **Centex Machining Inc** — 1513 Sam Bass Rd, Round Rock, TX · `(512) 255-1477` *(Round Rock industrial corridor)*
5. **Austin Precision Machining & Mfg** — 2219 Patterson Industrial Dr, Pflugerville, TX · `(512) 337-6598`
6. **Austin Custom CNC** — 6401 Airport Blvd, Austin, TX · `(512) 856-6750` *(Central Austin — easiest walk-in)*

### Wave 2 — AS9100D / ITAR Aerospace & High-Volume (Pitch Air-Gapped Mode + Net-Inspect Export)
7. **Method Mfg** — 4501 Dacy Ln, Buda, TX · `(512) 903-2600` *(AS9100D, ITAR, 5-axis lights-out automation + in-house CMM FAI — top design partner target)*
8. **Hagbros Precision** — 223 Tradesmen Dr, Hutto, TX · `(512) 341-9368` *(AS9100D, aerospace, auto, semi, HPC)*
9. **Specialty Machine Inc** — 20202 Alfalfa Dr, Lago Vista, TX · `(512) 267-4944` *(AS9100D, ITAR, 24/5 operations)*
10. **Austin Dynamics** — `austindynamics.com` *(AS9100, 5-axis CNC)*
11. **M Aerospace RTC** — Austin, TX *(AS9100, aerospace machining & 3D printing)*
12. **One Source Manufacturing Tech** — Leander, TX *(ISO 9001 / AS9100)*

---

## 3. Outreach Scripts (Do NOT Pitch "AI Software")

### A. Cold Email (Target: Quality Manager / Plant Owner)
**Subject:** Free 2-hour turnaround on your next FAI / CoC packet (Austin local)

> Hi [Name],
>
> I’m an engineer here in Austin building an open-source tool (**SpecPass**) that automates AS9102 Form 3 / PPAP / CoC packets from CMM CSVs and drawings—and exports straight into Net-Inspect or PDF.
>
> I’m not asking you to buy software. Send me **one non-ITAR drawing + CMM sheet** from a recent job, and I’ll turn around the complete, cross-checked Form 3 packet in **2 hours for free** so you can compare it against what your team does today.
>
> Open to a 10-minute coffee or stopping by your shop in [City] this week?
>
> Best,  
> [Your Name]  
> Austin, TX · [Phone] · `github.com/leronak47-collab/specpass`

### B. In-Person Walk-In Script (Works 5x Better Than Email for Machine Shops)
Walk in between **9:30 AM – 11:30 AM Tue–Thu** with your laptop open to `specpass_mvp.html`:
> *"Hi, I’m a local engineer building a free open-source tool for machine shops to cut AS9102 / PPAP inspection paperwork from 4 hours to 5 minutes. Is your Quality Manager free for 3 minutes? I’d love to show a quick demo and offer to run one of your upcoming commercial FAI packets for free."*

---

## 4. The 10 "Mom Test" Discovery Questions
1. *Walk me through the last time an OEM rejected or delayed a shipment over paperwork—what actually went wrong?*
2. *How many hours a week does your Quality team spend copying CMM results into AS9102 Form 3 or Net-Inspect?*
3. *What tools do you pay for today (InspectionXpert, DISCUS, HighQA, ProShop, or Excel)? What do you hate most about them?*
4. *Which CMMs are on your floor right now (Zeiss Calypso, Hexagon PC-DMIS, Mitutoyo, Keyence)?*
5. *How do you chase down Mill Test Certificates (MTCs) and heat-lot traceability from raw material suppliers?*
6. *What percentage of your jobs are ITAR/CUI vs. commercial (EV, robotics, semi, industrial)?*
7. *If an open-source tool ran 100% locally on your own shop PC (zero cloud upload) and exported straight into Net-Inspect, would IT/Quality approve it?*
8. *Who signs off on the final FAI packet, and what would make them trust an AI-assisted first draft?*
9. *If we cut FAI prep time by 80% and auto-chased missing MTCs, what would that be worth per month?*
10. *Can we run one non-ITAR part through it this week as a side-by-side test?*

---

## 5. 14-Day Sprint Targets (YC-Ready Traction)
- **Days 1–3:** Visit/call all 6 Wave 1 shops in Austin/Round Rock/Pflugerville/Hutto. Goal: **3 sample packets in hand**.
- **Days 4–7:** Run their real packets through SpecPass, fix every edge case in `src/pdf_extractor.js`, deliver results in < 2 hours.
- **Days 8–10:** Visit 4 Wave 2 AS9100D shops (start with Method Mfg & Hagbros) pitching **Air-Gapped Docker Mode + Net-Inspect Export**.
- **Days 11–14:** Convert **3–5 shops into paid design partners** (\$499–\$1,500/mo) or signed LOIs → submit YC application.
