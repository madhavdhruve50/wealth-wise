# WealthWise User Guide

A walkthrough of every feature. For installation and architecture, see the [root README](../README.md).

---

## 1. Dashboard — your single-glance snapshot

![Dashboard](screenshots/dashboard.png)

**What you see:**
- **Net Worth** — the sum of all assets across the Portfolio tab
- **Asset count** — total number of tracked items
- **Family members** — how many are in your family tree
- **Will coverage** — percentage of estate allocated in the Will tab (anything < 100% means some of your estate is unassigned)
- **Asset Breakdown** — per-category totals and % of net worth
- **Financial Tips** — generic guidance (emergency fund, SIP allocation, nominations)

**Tip:** if Will Coverage is less than 100%, head to the Will tab — unallocated portions create problems during estate execution.

---

## 2. Portfolio — manually-tracked assets

![Portfolio](screenshots/portfolio.png)

Use this tab for assets with **no live price feed**:

- Bank accounts / FDs
- Real estate
- Physical gold / jewellery
- Crypto held in cold wallets
- Anything "other"

**Actions:**
- Click **Add Asset** → fill in name, type, current value (INR), optional description.
- Delete via the trash icon on any row.
- The row color-coded badge tells you the category at a glance.

For live-priced holdings (stocks, MFs, ETFs), use the **Live Portfolio** tab instead — don't double-count them here.

---

## 3. Live Portfolio — real-time prices across brokers

![Live Portfolio](screenshots/live-portfolio.png)

Automatically fetches live prices for:

- **NSE stocks** (Zerodha holdings) via Yahoo Finance
- **Indian direct mutual funds** (IndMoney) via mfapi.in
- **US ETFs** (QQQ, etc.) via Yahoo Finance
- **London-listed ETFs** (VALU.L, etc.) via Yahoo Finance
- Live forex: `USDINR=X`, `GBPINR=X`

**What you see:**
- **Total Value (INR)** and **Total Value (USD)** cards with the live exchange rate shown underneath
- **Broker pills** — Zerodha / IndMoney / IBKR subtotals so you can see where your wealth sits
- Per-holding rows grouped by broker: live price (in native currency), quantity, value (INR), % of portfolio

**Editing quantities:**
Click the small pencil icon next to the quantity on any row. For MFs you can also enter the AMFI scheme code manually (or leave blank to auto-search by name).

**Refresh Prices button:**
Clears the 15-minute in-memory price cache and re-fetches. Use this if you want the absolute latest tick.

### Adding new holdings

Holdings are seeded once from the `SEED_HOLDINGS` list in `backend/routers/live_portfolio.py`. To add a new symbol:
- Append a new entry with `display_name`, Yahoo Finance `symbol`, `holding_type` (`stock` / `etf` / `mf`), broker, quantity, currency.
- Restart the backend and clear the live_holdings table (or just add a new row manually via `sqlite3`).

---

## 4. Family — your inheritors

![Family](screenshots/family.png)

Lightweight people manager. Each member has a **name**, **relationship** (spouse / child / parent / sibling / other), optional **email**, **phone**, and **notes**.

**Why email matters:** when the Afterlife feature triggers, the generated estate packet letter is addressed and intended for the email you store here. Email delivery is stubbed in this build, but the letters are rendered and logged for preview.

---

## 5. Will & Estate — percentage allocation

![Will & Estate](screenshots/will.png)

Assign each family member a percentage share of your estate.

**Rules:**
- Shares across all members should sum to 100% (less is allowed but flagged as "unassigned").
- Over-100% is permitted but is almost certainly a mistake — fix it.

**Simulate button** calculates how much each member receives in rupees given your current total net worth (manual Portfolio + live Live Portfolio values combined).

Use the simulation output to sanity-check: "Does Priya really need 50% here, or should some of that go to Arjun?"

---

## 6. Afterlife — the dead man's switch

![Afterlife](screenshots/afterlife.png)

The flagship feature. If you go silent for too long, your family automatically receives a complete estate packet: inheritance share, legal advisor contact, document locations, and a personal last letter from you.

### How it works

1. **Set a check-in interval** (default: 30 days).
2. Each time you open the app and click **"I'm Alive"**, the timer resets.
3. If you don't check in for the full interval, the system *triggers*:
   - A letter is generated for each family member who has a will entry
   - Each letter contains: your last letter, their share %, ₹ amount, the full will distribution for transparency, legal advisor contact, legal documents list, and next-steps guidance
   - The letters are persisted to the **Notification Log** (and in a production build, would be emailed/texted to family — currently stubbed).

### Modes

- **Auto** — missed check-in automatically triggers on the next status fetch. Use this if you want zero-maintenance.
- **Manual** — the trigger only fires when you explicitly click **Trigger Now**. Use this if you'd rather control the moment of release.

You can toggle the whole system off with the **Enabled** switch.

### What to fill in

1. **Your Full Name** — appears in the "Message from Madhav Dhruve" header of each letter.
2. **Legal Advisor** — the person your family should contact first. Name, firm, email, phone, notes.
3. **Last Letter** — a personal message to your family. Will be included verbatim in each letter.
4. **Legal Documents** — a list of important documents (will, insurance, property deeds, bank lockers, nominee forms, etc.) with storage location and access instructions. E.g. "Home safe (study, top drawer); key kept with Priya".

### Estate Packet Preview

Click any family member pill under **Estate Packet Preview** to see the exact letter they would receive. This is the best sanity-check before enabling the switch — read what each person is going to read.

### Testing the flow

The **Demo Controls** card at the bottom lets you backdate your last check-in by N days. In Auto mode, this will immediately push you into Warning / Overdue / Triggered state on the next status fetch. Combine with **Reset** to clear and start over.

### After a trigger fires

- The status card turns red and shows "Estate packets have been sent"
- All generated letters are in the **Notification Log** (click any row to view the full letter)
- You can **Reset / I'm Back** to clear the triggered state, reset the timer, and make it as if nothing happened (useful for testing or recovering from a false trigger)

---

## 7. AI Advisor — Claude with Indian-finance context

![AI Advisor](screenshots/advisor.png)

Streaming chat with Claude, grounded in Indian financial regulations (80C, LTCG, HUF structuring, NPS, nominees, PMS vs MF, etc.).

**Characteristics:**
- Powered by `claude-opus-4-7` with adaptive thinking
- System prompt is prompt-cached, so follow-up questions in the same conversation are much cheaper and faster
- Responses stream token-by-token so you see the answer being written
- The full conversation is persisted — refresh the page and your history is still there

**Good first questions:**
- "Walk me through section 80C and how to maximize it this FY."
- "Compare NPS vs ELSS for long-term retirement savings."
- "If I inherit ₹50L in equity, what's the LTCG implication if I sell within a year?"
- "How does HUF taxation work if I set one up as the karta?"

The advisor is for **educational guidance only** — it is not SEBI-registered investment advice, and you should always consult a qualified CA / financial planner before acting on anything material.

---

## Troubleshooting

| Problem                              | Fix                                                                                          |
| ------------------------------------ | -------------------------------------------------------------------------------------------- |
| Live Portfolio shows all zeros       | NSE may be closed / yfinance rate-limited. Click **Refresh Prices** or wait a few minutes.   |
| Advisor returns "authentication error" | Check that `ANTHROPIC_API_KEY` is set in `backend/.env` **before** starting uvicorn.        |
| Afterlife never auto-triggers        | Make sure Mode is set to **Auto**, Enabled, and your Check-in Interval is actually overdue. |
| Backend died with `yfinance` error   | Upgrade yfinance: `uv pip install -U yfinance`                                              |
| Can't find any MF by name            | mfapi.in search is fuzzy — try a shorter query, or enter the AMFI scheme code manually.     |

---

## What's not built yet

- Email / SMS delivery for Afterlife notifications (currently stubbed as "simulated_sent")
- Multi-user / authentication
- Historical net worth charts
- Tax harvesting suggestions
- Import flows (CAS statements, broker API integrations)
