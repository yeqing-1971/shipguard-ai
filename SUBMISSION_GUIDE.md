# 🚀 ShipGuard AI — Codegeist 2026 Deployment & Submission Guide (5% Human Finish Line)

> **Deadline:** **December 22, 2026 at 12:00 PM PT** (`https://codegeist2026.devpost.com`)
> **Prize Potential:** Up to **$16,500 cash** (1× Main Category up to $15,000 + 2× Team 2027 tickets + 1× Bonus Prize of $1,500) + Developer Swag Pack for the first 300 eligible submissions!

Everything in the codebase is built, syntax-checked, and unit/integration-tested. Follow these exact steps (~15–25 minutes total) to deploy to your free Atlassian Developer site, record the 3-minute demo, and submit on Devpost.

---

## Step 1 — Create Your Free Atlassian Cloud Developer Site (3 min)

1. Go to `https://developer.atlassian.com/console/myapps/` and sign in with your Atlassian account.
2. Create a free Cloud Developer Site (`https://go.atlassian.com/cloud-dev`) with **Jira** and **Confluence** enabled (and Rovo enabled on the site).
3. Generate an Atlassian API Token at `https://id.atlassian.com/manage-profile/security/api-tokens` (needed for `forge login`).

---

## Step 2 — Install Dependencies, Register & Deploy on Forge (5 min)

Run inside this project directory (`codegeist-2026/`):

```bash
# 1. Install Forge CLI globally (Node 24 recommended)
npm install -g @forge/cli

# 2. Authenticate Forge CLI with your Atlassian email + API token
forge login

# 3. Install Forge app dependencies
npm install

# 4. Register a real App ID in manifest.yml (replaces placeholder app.id automatically)
forge register "ShipGuard AI"

# 5. Validate manifest, scopes, and code with Forge Linter
forge lint

# 6. Deploy to Atlassian's serverless Forge runtime (development first, then production for judges!)
forge deploy -e development
forge deploy -e production
```

> **Tip on Teamwork Graph scopes:** If `forge lint` or `forge deploy` reports any workspace-specific preview notice on `read:graph:*`, verify your Developer Console has Teamwork Graph Preview enabled — or run `forge lint --fix` to reconcile scopes cleanly. The backend (`src/atlassian-client.js`) gracefully falls back to Jira Remote Links + Confluence v2 API if a site's graph is still warming up.

---

## Step 3 — Install on Jira & Confluence + Enable Assignable Rovo Agent (5 min)

```bash
# Install on Jira (production environment so judges can test via your shareable install link!)
forge install -e production --product jira --site your-site.atlassian.net

# Install on Confluence on the same site (grants Confluence v2 page publishing + spec drift reading)
forge install -e production --product confluence --site your-site.atlassian.net
```

### Enable Assignable Rovo Agent (Bonus Prize: Best Rovo Agents)
1. Open **Atlassian Studio** from the top-left app switcher in Jira.
2. Navigate to **Agents** → open **ShipGuard Release Guardian**.
3. Open **Configuration → Surfaces** and toggle **Work item** ON so the agent can be assigned directly to Jira tickets and `@mentioned` in comments!

### Verify `rovo:mcp` Discovery (Bonus Prize: Best Atlassian MCP App)
1. In **Atlassian Administration → Apps / Rovo MCP**, confirm **ShipGuard MCP** (`tag: shipgrd`) exposes all 5 tools:
   - `analyze-release-readiness`
   - `detect-dependency-cycles`
   - `audit-spec-drift`
   - `escalate-stale-blockers`
   - `publish-readiness-report`
2. *(Optional bonus visual for your video!)* Connect an external MCP client (Cursor or Claude Desktop) to your Atlassian MCP server and show `shipgrd__analyze-release-readiness` running directly from the IDE!

---

## Step 4 — Seed 6–8 Demo Issues in Jira + 2 Confluence Specs (3 min)

To mirror our built-in demo story live on your Atlassian Cloud site:
1. Create a Jira project **`PAY`** with Fix Version **`v4.2`**.
2. Create 3 linked issues forming a circular deadlock (`Blocks`):
   - `PAY-1` (Highest) blocks `PAY-2`
   - `PAY-2` (High) blocks `PAY-3`
   - `PAY-3` (Highest) blocks `PAY-1`
3. Create 2 Confluence pages in space **`ENG`** (one architecture spec linked to `PAY-1` with no "Rollback" heading, and one runbook with a Rollback section).
4. Open **Project Sidebar → ShipGuard AI** (`jira:projectPage`) and open **`PAY-1`** (`jira:issuePanel`) to watch live detection!

---

## Step 5 — Generate Shareable Judge Install Link & Optional Marketplace Ticket (3 min)

1. In **Atlassian Developer Console** (`https://developer.atlassian.com/console/myapps/`) → open **ShipGuard AI** → **Distribution**:
   - Switch Distribution status to **Sharing** (enable distribution).
   - Copy the **Installation Link** — **mandatory** for Codegeist 2026 Devpost submission so judges can install and test!
2. *(Optional — qualifies for the **$1,500 Best Marketplace Published App** bonus track!)*
   - Submit an Atlassian Marketplace listing review ticket via `https://marketplace.atlassian.com` referencing your `production` Forge version (zero external egress = eligible for **Runs on Atlassian** badge!) and include the Marketplace listing URL or review ticket ID on Devpost.

---

## Step 6 — Record Video & Submit on Devpost (5 min)

1. Record a **~3-minute** (strictly under 5 minutes!) public YouTube video following [DEMO_SCRIPT.md](./DEMO_SCRIPT.md).
2. Submit on **`https://codegeist2026.devpost.com`** before **December 22, 2026 12:00 PM PT**:
   - **Primary Category:** `Apps for Software Teams`
   - **Opt-in Bonus Prizes:** Check **Best Rovo Agents**, **Best Atlassian MCP App**, **Best Teamwork Graph Integration** (and **Best Marketplace Published App** if you submitted the Marketplace review ticket!).
   - **Required Links:**
     - Public YouTube demo video URL (< 5 min)
     - Forge Distribution Installation Link (`production` environment)
     - Public GitHub repository link containing this full codebase + `README.md`
   - **Technology Tags:** `atlassian-forge`, `jira`, `confluence`, `rovo`, `rovo-mcp`, `teamwork-graph`, `nodejs`, `react`
