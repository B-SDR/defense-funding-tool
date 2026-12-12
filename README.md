# Defence & Dual-Use Funding Finder

A small web app that helps companies (startups, SMEs, mid-caps, large enterprises) find **European Union and NATO funding schemes and procurement channels** for defence or dual-use projects.

## How it works

1. You fill in a short questionnaire: country of establishment, company size, EU ownership/control, sector (defence vs dual-use), project type, TRL, consortium size, and the type of funding you need.
2. The matching engine (`src/engine.js`) checks your profile against the eligibility rules of every programme in `data/programs.json`.
3. You get a ranked list of matching programmes, plus "near misses" (programmes 1-2 criteria away) with the exact missing criteria.

## Covered schemes (23 programmes)

- **EU**: EDF, EDIP, SAFE (indirect), EDIRPA, ASAP, CEF military mobility, STEP, Horizon Europe Cluster 3, EIC Accelerator / Pathfinder / Transition, EUDIS, EIB Group / InvestEU, Eurostars/Eureka, ERDF regional funds
- **NATO**: DIANA, NATO Innovation Fund, NATO SPS, NSIP (host nation support infrastructure), NSPA (procurement channel, not a grant)
- **National (France example)**: RAPID, ASTRID, France 2030, Defence Innovation Fund

## Run locally

```bash
npm start          # serves on http://localhost:8000
# or: python3 -m http.server 8000
```

Then open http://localhost:8000 — the app is static (no build step) and also works when deployed to GitHub Pages.

## Tests

```bash
npm test           # node --test tests/
```

## Adding or editing a programme

Edit `data/programs.json`. Each entry has structured `eligibility` rules (geography `levels`, `sizes`, `sectors`, `projectTypes`, `ownership`, `minPartners`, `minCountries`, `trlMin`/`trlMax`, `needs`) plus `indirect` / `channelOnly` flags. The engine and tests pick up changes automatically.

## Disclaimer

Results are indicative eligibility screening, not legal advice — always verify on the official programme pages linked in each result card.
