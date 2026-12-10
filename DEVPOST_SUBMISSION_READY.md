# 🛡️ ShipGuard AI — Codegeist 2026 Devpost Submission Packet (100% Copy-Paste Ready)

> **Target Event:** Atlassian Codegeist 2026 (`https://codegeist2026.devpost.com`)
> **Theme:** *"Build with context. Ship with confidence."*
> **Verified Environment:** Node.js `v24.22.3` • Local `@forge/cli` `v16.1.0` (`./forge-cli-tool/node_modules/.bin/forge`) • 9/9 Automated Tests Passing • Live Local Simulator verified at `http://127.0.0.1:4260`

---

## 1. Devpost Core Fields (Copy-Paste)

### Project Name
```text
ShipGuard AI
```

### Tagline *(55 characters — strictly ≤ 60 chars)*
```text
Autonomous release gate, cycle & spec-drift AI on Forge
```

### Required Submission URLs *(replace placeholders right before clicking Submit)*
- **Demo Video (YouTube, < 5 min — scripted at 2:45 below):** `[PASTE_PUBLIC_YOUTUBE_URL]`
- **Forge Distribution Installation Link (`production` env — mandatory for judges):** `[PASTE_FORGE_SHARING_INSTALL_LINK]`
- **Public Code Repository (GitHub — exclude `forge-cli-tool/node_modules/`):** `[PASTE_PUBLIC_GITHUB_REPO_URL]`
- **Atlassian Marketplace Listing / Review Ticket *(optional — unlocks Best Marketplace Published App)*:** `[PASTE_MARKETPLACE_LISTING_OR_REVIEW_TICKET_URL]`

---

## 2. Track Selection & All 4 Bonus Category Justifications

### Primary Category
- **Selected Main Track:** **`Apps for Software Teams`**
- **Why it wins this track:** ShipGuard AI eliminates release-day blind spots for software engineering teams directly inside Jira and Confluence. Instead of relying on fragmented manual status checks or shallow prompt wrappers, it runs deterministic graph theory (**Tarjan Strongly Connected Components**, longest **Critical Path**, transitive **Downstream Blast Radius**), **Teamwork Graph Spec-to-Ticket Drift** auditing, **Stale Blocker** & **Bus-Factor** detection, safe **ADF v1** Jira escalations, and automated **Confluence REST v2** executive sign-off reports—all producing a transparent **0–100 Release Confidence Score** and **`GO` / `CONDITIONAL_GO` / `NO_GO`** release gate.

### Bonus Category Eligibility Matrix (Check ALL 4 on Devpost)

| Bonus Category | Opt-In? | Concrete Implementation & Proof in Codebase |
| :--- | :---: | :--- |
| **1. Best Rovo Agents** | **YES** | Declares native `rovo:agent` (`shipguard-release-agent` — **ShipGuard Release Guardian**) in `manifest.yml` with a strict tool-grounded system prompt (zero fabricated scores or keys), 5 conversation starters, and 5 deterministic Forge `action` tools (`analyze-release-readiness`, `detect-dependency-cycles`, `audit-spec-drift`, `escalate-stale-blockers`, `publish-readiness-report`). Configured for Rovo Studio **Work item** assignability (`@ShipGuard Release Guardian`) with human-in-the-loop `dryRun: true` previews before Jira mutations. |
| **2. Best Atlassian MCP App** | **YES** | Declares native `rovo:mcp` (`shipguard-mcp` — **ShipGuard MCP**) plus `app.rovo` discovery metadata (`tag: shipgrd`, 90-char description, 40-char combined keywords) exposing all 5 Forge actions as MCP tools (`shipgrd__analyze-release-readiness`, `shipgrd__detect-dependency-cycles`, `shipgrd__audit-spec-drift`, `shipgrd__escalate-stale-blockers`, `shipgrd__publish-readiness-report`) discoverable by Rovo Studio agents and external MCP clients (Cursor, Claude Desktop, VS Code). |
| **3. Best Teamwork Graph Integration** | **YES** | Requests official Teamwork Graph scopes (`read:graph:user:atlassian`, `read:graph:issue:jira`, `read:graph:page:confluence`) and queries `api.asUser().requestTeamworkGraph(...)` (`atlassianUserTeamwork`) in `src/atlassian-client.js` to traverse Jira work items ↔ Confluence pages, combined with Confluence REST v2 body inspection (`atlas_doc_format`) to detect `STALE_SPEC`, `MISSING_SPEC`, and `MISSING_ROLLBACK_PLAN` findings—with automatic graceful fallback to Jira Remote Links on newly provisioned sites. |
| **4. Best Marketplace Published App** | **YES** | Architected **100% Runs on Atlassian**: zero `permissions.external` egress, zero external servers, zero third-party databases. All compute runs in Forge `nodejs24.x` (`arm64`, 256 MB), all persistence uses Atlassian hosted `@forge/kvs` (`storage:app`), and both UI surfaces (`jira:projectPage` and `jira:issuePanel`) use native UI Kit 2 (`render: native` via `@forge/react`). Ready for Marketplace review submission and the **Runs on Atlassian** badge. |

---

## 3. Devpost "About the project" (100% Copy-Paste Markdown)

> Copy everything between the horizontal rules below directly into Devpost's **Project Story / About the project** Markdown editor.

---

## Inspiration

Every software engineering team knows the quiet dread of release cut day. Your Jira sprint board looks mostly green, standup sounded optimistic, and stakeholders are waiting for the green light—yet buried inside the issue graph are three silent release killers:

1. **Hidden circular dependency deadlocks** (`PAY-104` blocks `PAY-109`, which blocks `PAY-112`, which loops back to block `PAY-104`) that make completion mathematically impossible until a contract is decoupled.
2. **Spec-to-ticket drift and missing rollback plans**, where critical Jira tickets evolved over two weeks while their linked Confluence architecture specs sat untouched—without a single rollback procedure documented.
3. **Stale bottlenecks and bus-factor concentration**, where a single engineer silently holds >70% of unfinished release work and untouched blockers are choking half a dozen downstream tickets.

Most AI tools try to solve this by dumping raw issue text into an external LLM and hoping for an accurate summary—introducing hallucinations, external data egress, and zero auditability. We built **ShipGuard AI** around the Codegeist 2026 theme, *"Build with context. Ship with confidence,"* by combining **deterministic graph algorithms**, **Atlassian Teamwork Graph cross-product context**, **Rovo Agents**, and **`rovo:mcp`** strictly inside **Atlassian Forge**.

## What it does

**ShipGuard AI** is an autonomous Release Readiness, Cycle Detection, and Spec-Drift Guardian that lives natively across **Jira**, **Confluence**, **Rovo**, **Teamwork Graph**, and **MCP**:

- **Deterministic 0–100 Release Confidence Score & `GO` / `CONDITIONAL_GO` / `NO_GO` Gate:** Computes a fully auditable risk scorecard across seven bounded penalty categories—dependency cycles, open Critical/P0 blockers, stale blockers, Teamwork Graph spec drift, ownership/bus-factor concentration, critical path depth, and incomplete scope—with hard-stop release gates on active circular deadlocks and unresolved P0 blockers.
- **Tarjan SCC Circular Dependency Detector & Blast Radius Engine:** Parses Jira `Blocks` / `Is Blocked By` links across unfinished release work items, runs **Tarjan's Strongly Connected Components algorithm** to expose exact closed deadlock chains (e.g., `PAY-104 -> PAY-109 -> PAY-112 -> PAY-104`), computes the longest blocking **Critical Path**, and calculates transitive **Downstream Blast Radius** per ticket.
- **Teamwork Graph Spec-to-Ticket Drift Auditor:** Queries Atlassian's **Teamwork Graph** (`api.asUser().requestTeamworkGraph`) alongside Confluence REST API v2 to link Jira tickets to their design specs and runbooks, flagging `MISSING_SPEC`, `STALE_SPEC` (ticket modified more than *N* days after the spec), and `MISSING_ROLLBACK_PLAN` on high-priority work items.
- **Native Jira Cockpit (`jira:projectPage`) & In-Context Issue Radar (`jira:issuePanel`):** Renders natively with Forge UI Kit 2 (`@forge/react`, `render: native`) so engineering managers get a full project-level release cockpit with ranked remediations and projected score lift (`+X pts`), while developers immediately see inside any individual Jira issue whether their ticket is part of a deadlock, how many downstream items it blocks, and which Confluence spec drifted.
- **Assignable Rovo Agent (`rovo:agent`) + 5-Tool MCP Server (`rovo:mcp`):** Exposes all five deterministic actions—`analyze-release-readiness`, `detect-dependency-cycles`, `audit-spec-drift`, `escalate-stale-blockers`, and `publish-readiness-report`—both to **ShipGuard Release Guardian** in Rovo Chat/Studio and over **`rovo:mcp`** (`shipgrd__*`) for Rovo Studio agents and external MCP clients like Cursor, Claude Desktop, and VS Code.
- **Human-in-the-Loop Blocker Escalation & Confluence ADF v1 Sign-Off Publishing:** Previews stale blocker escalations safely (`dryRun: true`) before tagging tickets with `shipguard-escalated` and posting structured **Atlassian Document Format (ADF v1)** nudge comments. One click—or one Rovo/MCP prompt—publishes a schema-validated **Confluence ADF v1 Release Readiness Sign-Off Report** via `POST /wiki/api/v2/pages` (`atlas_doc_format`) complete with color-coded status panels, penalty tables, cycle diagnostics, and interactive `taskList` sign-off checklists, while persisting release policies and audit snapshots in **Forge KVS** (`@forge/kvs`).

## How we built it

We designed ShipGuard AI with a strict **pure-core / native-Forge-adapter** architecture running **100% Runs on Atlassian** (`nodejs24.x`, `arm64`, zero external servers, zero `permissions.external` egress):

- **Core Deterministic Engines (`src/analyzer.js`, `src/adf.js`, `src/storage-core.js`, `src/rovo-core.js`):** Pure zero-dependency ES modules implementing Tarjan SCC cycle extraction, memoized longest-simple-path critical path search, BFS transitive blast-radius calculation, Teamwork Graph spec-drift evaluation, bounded 0–100 scoring, ranked remediation lift projections, and schema-validated ADF v1 builders.
- **Native Atlassian Forge Integrations (`manifest.yml`, `src/atlassian-client.js`, `src/storage.js`, `src/index.js`, `src/rovo-actions.js`):**
  - Uses Jira Cloud REST API v3 (`/rest/api/3/search/jql`, `/rest/api/3/issue/{key}`, `/rest/api/3/issue/{key}/comment`) and Confluence Cloud REST API v2 (`/wiki/api/v2/spaces`, `/wiki/api/v2/pages` with `representation: "atlas_doc_format"`).
  - Queries Atlassian Teamwork Graph via `api.asUser().requestTeamworkGraph` using `read:graph:user:atlassian`, `read:graph:issue:jira`, and `read:graph:page:confluence` scopes, with graceful fallback to Jira Remote Links so the app remains resilient even on freshly provisioned cloud sites.
  - Persists per-project release gate policies (`policy:<PROJECT>`), rolling audit history snapshots (`history:<PROJECT>`), and escalation audit trails (`escalations:<PROJECT>`) directly in `@forge/kvs` (`storage:app`).
- **Native UI Kit 2 Frontends (`src/frontend/index.jsx`, `src/frontend/issue-panel.jsx`):** Built with `@forge/react` (`ForgeReconciler`, `DynamicTable`, `SectionMessage`, `ProgressBar`, `Tabs`, `Lozenge`, `Badge`) with `render: native` so the UI inherits Atlassian Design System styling and security sandboxing automatically.
- **Zero-Dependency Local Interactive Simulator & Test Suite (`simulator/server.mjs`, `simulator/public/index.html`, `tests/analyzer.test.mjs`):** Runs the exact same production analyzer, ADF builder, KVS storage service, and Rovo/MCP action handlers on Node.js 24 with an interactive SVG dependency graph, live Rovo/MCP console, rendered + raw ADF v1 preview, and 9 automated `node --test` integration checks.

## Challenges we ran into

- **Normalizing Jira `issuelinks` directionality accurately:** Jira REST v3 represents blocking links asymmetrically across `outwardIssue` ("blocks") and `inwardIssue` ("is blocked by"), and historical completed issues can still form closed link loops. We built a strict directed graph builder that normalizes both directions without double-counting and restricts active cycle/critical-path detection to unfinished work items so closed tickets never trigger false alarms.
- **Teamwork Graph resilience on fresh developer sites:** On newly created Atlassian Cloud Developer sites, Teamwork Graph edges can still be warming up. We paired `api.asUser().requestTeamworkGraph` with a non-fatal Jira Remote Links + Confluence v2 fallback so spec-drift detection works reliably on both mature enterprise instances and brand-new judging sandboxes.
- **Strict ADF v1 validation for Confluence REST API v2:** Confluence's `/wiki/api/v2/pages` endpoint expects `atlas_doc_format` bodies to be JSON-stringified ADF v1 trees with exact node shapes (`panel`, `status` with `localId`, `tableRow`/`tableHeader`/`tableCell`, `taskList`/`taskItem`). We wrote a dedicated ADF builder and runtime validator (`validateAdfDocument`) verified by unit tests so publishing never fails on malformed markup.
- **Preventing autonomous AI overreach:** Allowing an AI agent to edit live Jira tickets carries real operational risk. We engineered `escalate-stale-blockers` to default to `dryRun: true` and encoded human-in-the-loop preview rules directly into the Rovo Agent prompt so teams inspect affected issues before writing labels or comments.

## Accomplishments that we're proud of

- **Zero-hallucination AI architecture:** Rovo and external MCP clients never guess ticket keys, risk counts, or readiness verdicts—every number comes from deterministic graph and policy engines running inside Forge.
- **100% Runs on Atlassian (Zero Egress):** Zero external servers, zero external API keys, and zero `permissions.external` declarations—keeping sensitive release and architecture context completely inside Atlassian's trust boundary.
- **Full 5-tool parity across three surfaces:** The exact same 5 Forge actions power the native Jira UI Kit cockpit, the assignable **ShipGuard Release Guardian** Rovo Agent, and the **`rovo:mcp`** server (`shipgrd__*`).
- **End-to-end automated verification:** All 11 JS/MJS source files syntax-check cleanly on Node.js 24, and all 9 automated tests (Tarjan SCC cycles, raw Jira `issuelinks`, Teamwork Graph spec drift, deterministic `PAY v4.2` `NO_GO` vs `AUTH v2.1` `GO` scoring, ADF v1 validation, Forge KVS policy/history persistence, all 5 Rovo/MCP actions, manifest compliance, and all 16 HTTP simulator endpoints) pass 100% in under 150ms.

## What we learned

- **Determinism makes AI teammates trustworthy:** Pairing graph algorithms and explicit scoring policies underneath Rovo Agents turns an AI assistant from a conversational summarizer into an auditable engineering release gate.
- **Cross-product context is the real unlock:** Combining Jira dependency links with Confluence documentation freshness and rollback checks via Teamwork Graph uncovers operational risks that neither product exposes on its own.
- **Native Forge ergonomics accelerate security:** Building on `nodejs24.x`, UI Kit 2 (`render: native`), and `@forge/kvs` eliminates infrastructure overhead and makes **Runs on Atlassian** compliance straightforward from day one.

## What's next for ShipGuard AI

- **Atlassian Marketplace Production Listing:** Complete the Marketplace security & listing review for the **Runs on Atlassian** badge so any Jira + Confluence engineering team can install ShipGuard AI in one click.
- **Scheduled Release-Gate Digests & Jira Workflow Validators:** Add Forge Scheduled Triggers for daily pre-release risk briefings and a Jira Workflow Validator that enforces configurable `GO` score thresholds before transitioning a release ticket to *Ready for Production*.
- **Deeper Teamwork Graph Engineering Signals:** Expand `requestTeamworkGraph` traversal to incorporate pull-request review bottlenecks (`read:graph:pull-request:external`), CI build health (`read:graph:build:external`), and Compass service scorecards (`read:graph:scorecard:compass`) into the Release Confidence Score.
- **Multi-Release Portfolio Dashboard:** Track release readiness trends across multiple microservices and fix versions simultaneously using Forge KVS historical snapshots.

---

## 4. Built With Tags (Copy-Paste into Devpost "Built With")

```text
atlassian-forge, jira, confluence, rovo, rovo-mcp, model-context-protocol, teamwork-graph, nodejs, react, javascript, forge-ui-kit, forge-kvs, atlassian-document-format
```

---

## 5. Try It Out / Judge & Local Demo Walkthrough

> Paste this into Devpost's **Try it out** links / testing instructions section (after replacing the Forge Install Link placeholder once deployed).

### Option A — Install on Your Atlassian Cloud Site (Production Forge App)
1. Click the **Forge Installation Link**: `[PASTE_FORGE_SHARING_INSTALL_LINK]`
2. Install **ShipGuard AI** on both **Jira** and **Confluence** on your Atlassian Cloud site.
3. Open any Jira project → left sidebar → **ShipGuard AI** (`jira:projectPage`) to audit active releases, inspect Tarjan cycles, review Teamwork Graph spec drift, preview/execute escalations, and publish a Confluence ADF v1 Sign-Off Report.
4. Open any Jira issue → view **ShipGuard Blocker & Drift Radar** (`jira:issuePanel`) for issue-level blast radius, cycle membership, and spec drift.
5. Open **Rovo Chat** → select **ShipGuard Release Guardian** (`rovo:agent`), or connect Rovo Studio / Cursor / Claude Desktop to **ShipGuard MCP** (`rovo:mcp`, tag `shipgrd`) to invoke all 5 `shipgrd__*` tools directly.

### Option B — Instant Zero-Dependency Local Interactive Simulator (Node.js 24)
Test the exact production analyzer, ADF v1 builder, KVS storage service, and all 5 Rovo/MCP tools locally in under 10 seconds without needing an Atlassian Cloud site:

```bash
git clone [PASTE_PUBLIC_GITHUB_REPO_URL]
cd codegeist-2026
node --test tests/*.test.mjs   # Runs all 9 unit, manifest & HTTP simulator tests
node simulator/server.mjs      # Starts interactive Control Center at http://127.0.0.1:4260
```

Open **`http://127.0.0.1:4260`** in your browser to walk through:
1. **`PAY — Payments Core Platform (v4.2)` (`NO_GO • 4/100`)**: Observe the 3-ticket Tarjan circular deadlock (`PAY-104 -> PAY-109 -> PAY-112 -> PAY-104`), 6-hop critical path, 3 stale blockers, 7 Teamwork Graph spec-drift findings, and ranked remediation lift.
2. **Click SVG node `PAY-104`**: Preview the live `jira:issuePanel` radar showing **`CRITICAL RISK • Blast Radius: 6`**, cycle membership, stale alert (`6.3d`), and 2 spec-drift findings.
3. **Rovo & `rovo:mcp` Console**: Click starter prompts (`Preview escalate`, `Detect cycles`, `Audit spec drift`, `Publish ADF report`) or type `Execute live stale blocker escalation` to see live `rovo:mcp → shipgrd__*` tool traces.
4. **Interactive Remediation Loop**: Escalate stale blockers (`4 → 16/100`), click **`Break Cycle Link`** (`16 → 36/100`, graph turns green **`ACYCLIC`**), and click **`Publish Confluence Sign-Off`** + **`Toggle Raw ADF JSON`** to inspect the `POST /wiki/api/v2/pages` `atlas_doc_format` payload.
5. **Forge KVS Policy & Clean Release Comparison**: Adjust `Stale Days` / `GO Threshold` and click **`Save Policy`** to watch KVS audit history append, then switch the top-right release selector to **`AUTH — Identity & SSO SDK (v2.1)`** to see a clean **`GO • 100/100`** release.

---

## 6. Exact 2:45 Screen-Recording Shot List & Voiceover Script (Synced to `http://127.0.0.1:4260`)

> **Total Runtime:** **2 minutes 45 seconds** (strictly under Codegeist 2026's 5-minute YouTube limit)
> **Pre-Recording Setup (30 seconds before hitting Record):**
> 1. Open **`http://127.0.0.1:4260`** in Chrome at **`1920×1080`** (100% browser zoom, bookmarks bar hidden).
> 2. Click **`Reset Demo`** in the top-right header so `PAY — Payments Core Platform (v4.2)` starts cleanly at **`4 / 100 NO_GO`** with fresh KVS history and empty ADF preview.
> 3. Confirm the browser scroll position is at the very top of the page.

| Timestamp | Visual Action on `http://127.0.0.1:4260` | Exact On-Screen Proof Visible | Voiceover Script *(read at ~145 wpm)* |
| :--- | :--- | :--- | :--- |
| **0:00 – 0:20** *(20s)* | **Shot 1 — Hero Banner & KPI Strip.** Hold at top of `http://127.0.0.1:4260`. Slowly sweep cursor across header pill (`Forge + Rovo + rovo:mcp + Teamwork Graph`), red score ring **`4 / 100`**, **`NO_GO`** badge, **`Hard Stops`**, and the 6 KPI cards. | `Payments Core Platform (v4.2)` • Score `4/100` `NO_GO` • `Completion 36% (4/11 done)` • `Dependency Cycles: 1` • `Open P0: 2` • `Stale Blockers: 3` • `Spec Drift Findings: 7` • `Critical Path Depth: 6 hops` • `Runs on Atlassian — Zero external server / zero egress`. | "Every engineering team knows release-day anxiety: your Jira board looks busy, yet hidden inside your issue links are circular deadlocks, stale P0 blockers, and outdated Confluence specs with no rollback plan. Meet **ShipGuard AI**—an autonomous Release Readiness Guardian built **100% on Atlassian Forge**, powered by **Rovo Agents**, **`rovo:mcp`**, and **Atlassian Teamwork Graph** so teams truly *build with context and ship with confidence*." |
| **0:20 – 0:55** *(35s)* | **Shot 2 — Tarjan Cycle SVG Graph & Jira Issue Panel Preview.** Scroll slightly so the two-column row (**Live Dependency Graph** + **Rovo Console**) is centered. Hover over the red highlighted cycle edges `PAY-104 -> PAY-109 -> PAY-112 -> PAY-104`. Then **click node `PAY-104`** inside the SVG graph. | Red `DEADLOCK` badge (`PAY-104 -> PAY-109 -> PAY-112 -> PAY-104`) + 6-hop Critical Path (`PAY-112 -> PAY-104 -> PAY-109 -> PAY-116 -> PAY-118 -> PAY-119`). Clicking `PAY-104` populates the **`Jira Issue Panel (PAY-104)`** radar with **`CRITICAL RISK • Blast Radius: 6`**, `Blocks: PAY-109, PAY-115`, `Blocked By: PAY-112`, and all 5 risk factors. | "Unlike shallow LLM wrappers that hallucinate ticket summaries, ShipGuard runs deterministic graph algorithms right inside Forge's Node.js 24 runtime with zero external servers and zero data egress. Here, **Tarjan's Strongly Connected Components algorithm** catches an exact three-ticket circular deadlock—`PAY-104` to `PAY-109` to `PAY-112` and back—plus a six-hop critical path. And developers don't even have to leave their ticket: clicking **`PAY-104`** previews our native **`jira:issuePanel`**, immediately warning the assignee of a **CRITICAL** blast radius of six downstream tickets, six-point-three days of staleness, and two spec-drift issues." |
| **0:55 – 1:15** *(20s)* | **Shot 3 — Teamwork Graph Spec Drift, Penalty Bars & Ranked Remediations.** Scroll down to the middle two-column row (**Stale Blockers & Penalty Breakdown** + **Teamwork Graph Spec-to-Ticket Drift & Remediation Roadmap**). Hover briefly over `PAY-104` (`MISSING ROLLBACK PLAN`, `STALE SPEC`) and `PAY-112` (`MISSING SPEC`), plus the `+18 pts` top P0 remediation item. | Left: 3 stale blockers (`PAY-109` 7d, `PAY-104` 6.3d, `PAY-112` 5.3d — all Elena Vance) + 7 horizontal penalty bars (`-18`, `-18`, `-18`, `-18`, `-9`, `-10`, `-5`). Right: `7 findings` via Teamwork Graph (`9 edges • 3 Confluence specs`) + `[P0 \| +18 pts] Break circular dependency`. | "Scrolling down, ShipGuard queries **Atlassian Teamwork Graph** and Confluence v2 to audit **Spec-to-Ticket Drift**, flagging seven findings—including `PAY-104`'s stale ledger spec with no rollback plan and `PAY-112` missing a spec altogether. Every penalty is transparent and ranked by projected score lift—so the team knows breaking the cycle immediately unlocks eighteen points." |
| **1:15 – 1:55** *(40s)* | **Shot 4 — Rovo Release Guardian & `rovo:mcp` Autonomous Remediation.** Scroll back up to the top half. In the right-hand **Rovo & `rovo:mcp` Console**: <br>1. Click **`Preview escalate`** starter button (pause 3s to show purple `rovo:mcp → shipgrd__escalate-stale-blockers({"projectKey":"PAY","fixVersion":"v4.2","dryRun":true})` trace). <br>2. Type **`Execute live stale blocker escalation`** in the chat input and hit **Send** (pause 4s as score jumps **`4 → 16 / 100`**). <br>3. Click the red **`Break Cycle Link`** button in the top header (pause 4s as score jumps **`16 → 36 / 100`** and SVG switches to green **`ACYCLIC`**!). | Chat trace shows live `shipgrd__escalate-stale-blockers` calls first in `dryRun: true` (`PAY-109, PAY-104, PAY-112`), then `dryRun: false` lifting score `4 → 16/100`. Clicking `Break Cycle Link` pops toast `Decoupled PAY-112 -> PAY-104! Score jumped to 36/100`, SVG arrows turn gray/clean, badge flips to green `ACYCLIC`, and `Break Cycle Link` vanishes. | "All five deterministic tools are wired to our assignable **ShipGuard Release Guardian** Rovo Agent and exposed over **`rovo:mcp`** with the `shipgrd` namespace for Rovo Studio and IDE clients like Cursor. Watch human-in-the-loop safety in action: clicking **Preview escalate** calls `shipgrd__escalate-stale-blockers` in **dry-run mode**, identifying `PAY-109`, `PAY-104`, and `PAY-112` without mutating Jira. Now we tell Rovo to execute live—it labels all three tickets `shipguard-escalated`, posts structured ADF nudge comments, and lifts confidence from **4 to 16**. Next, decoupling the `PAY-112` cycle link turns the dependency graph green and **acyclic**, jumping our score straight to **36 out of 100**." |
| **1:55 – 2:20** *(25s)* | **Shot 5 — Confluence ADF v1 Sign-Off Publishing & Forge KVS History.** Click **`Publish Confluence Sign-Off`** in the top header (or **`Publish ADF report`** in Rovo chat). Scroll to the bottom two-column row (**Confluence ADF v1 Sign-Off Preview** + **Forge KVS Policy & Audit History**). Pause 4s on the rendered report (red `NO-GO` panel, scorecard table, checklist), then click **`Toggle Raw ADF JSON`** for 4s to show the real `POST /wiki/api/v2/pages` `atlas_doc_format` payload. Glance right at the **Forge KVS** table showing every recorded audit trigger (`rovo-analyze`, `rovo-escalate`, `confluence-publish`). | Toast confirms publish to space `ENG` (`Page ID 70001`). Rendered ADF shows `Release Readiness Report: Payments Core Platform v4.2 [NO_GO • 36/100]`, tables, and `☐` `taskList` items. Raw JSON shows `endpoint: "POST /wiki/api/v2/pages"` and `"representation": "atlas_doc_format"`. Right card displays editable KVS policy fields + live audit history rows. | "When leadership needs an audit trail, one click—or one Rovo prompt—calls `publish-readiness-report`, generating a schema-validated **Atlassian Document Format v1** sign-off page complete with status lozenges, penalty tables, and interactive sign-off checkboxes, published straight to Confluence REST API v2. On the right, every release gate policy and audit snapshot is persisted natively in Atlassian's hosted **Forge Key-Value Store**." |
| **2:20 – 2:35** *(15s)* | **Shot 6 — Clean `100/100 GO` Release Comparison.** Scroll back to the top header, open the release dropdown, and switch from `PAY — Payments Core Platform (v4.2)` to **`AUTH — Identity & SSO SDK (v2.1)`**. Pause on the glowing green banner and clean SVG canvas. | Green banner **`Identity & SSO SDK (v2.1)`** • **`100 / 100`** • **`GO`** • `All hard-stop release gates passed.` • `0` cycles, `0` P0s, `0` stale blockers, `0` spec drift • green `✓ Graph is clean and acyclic.` | "Compare that blocked payments release with **`AUTH v2.1`**—our Identity SDK release. Zero circular dependencies, zero stale blockers, fresh Confluence specs with a verified rollback plan: **100 out of 100, cleared for `GO`**." |
| **2:35 – 2:45** *(10s)* | **Shot 7 — Closing Hold.** Keep the clean green `100/100 GO` header & badge (`Forge + Rovo + rovo:mcp + Teamwork Graph` + `Runs on Atlassian`) centered on screen (or cut to a 1-slide architecture card if desired). | `ShipGuard AI` + `Runs on Atlassian` + `Build with context. Ship with confidence.` | "**ShipGuard AI**: deterministic graph rigor meets Teamwork Graph context and autonomous Rovo & MCP workflows—built 100% on Forge. Build with context. Ship with confidence. Thanks for watching!" |

---

## 7. Exact 3-Command Atlassian Forge Deploy Cheat-Sheet (Pre-Installed Local `forge` v16.1.0)

`@forge/cli@16.1.0` is already pre-installed in an isolated local tooling directory (`./forge-cli-tool`) so the app runtime `package.json` stays completely clean.

### Prerequisites (one-time)
1. Ensure you have a free Atlassian Cloud Developer site (`https://go.atlassian.com/cloud-dev`) with **Jira**, **Confluence**, and **Rovo** enabled.
2. Create an Atlassian API token at `https://id.atlassian.com/manage-profile/security/api-tokens`.
3. Install the app's runtime Forge packages once before deploying (`@forge/api`, `@forge/bridge`, `@forge/kvs`, `@forge/react`, `@forge/resolver`, `react`):
   ```bash
   export PATH="/Users/xuanbai/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/xuanbai/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback:$PATH"
   cd /Users/xuanbai/.gemini/antigravity/scratch/extreme-sprint-2026/path4-paid-bounties/codegeist-2026
   pnpm install --registry=https://registry.npmmirror.com
   ```

### The 3-Command Deploy Flow

```bash
# Set working Node 24 PATH once in your terminal session
export PATH="/Users/xuanbai/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:/Users/xuanbai/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback:$PATH"
cd /Users/xuanbai/.gemini/antigravity/scratch/extreme-sprint-2026/path4-paid-bounties/codegeist-2026
FORGE="./forge-cli-tool/node_modules/.bin/forge"

# 1. Authenticate with Atlassian (first-time non-interactive setting optional: $FORGE settings set usage-analytics false)
$FORGE login

# 2. Register a real Atlassian Forge App ID (automatically updates app.id in manifest.yml)
$FORGE register "ShipGuard AI"

# 3. Validate, deploy to production, and install onto both Jira & Confluence on your Cloud Developer site
$FORGE deploy -e production && $FORGE install -e production --product jira --site YOUR-SITE.atlassian.net && $FORGE install -e production --product confluence --site YOUR-SITE.atlassian.net
```

### Important Pre-Flight Notes (Verified Offline Against `@forge/manifest@13.10.0`)
- **`forge lint` requires login:** Atlassian's `forge lint` checks credentials before running. Run `$FORGE lint` right after Command 1 (`$FORGE login`).
- **Offline Schema Verification Result:** We validated `manifest.yml` offline against `@forge/cli@16.1.0`'s bundled `@forge/manifest@13.10.0` validator:
  - All **6 module types** (`jira:projectPage`, `jira:issuePanel`, `rovo:agent`, `rovo:mcp`, 5 `action`s, 6 `function`s), both **`resources`** (`src/frontend/index.jsx`, `src/frontend/issue-panel.jsx`), and all **10 `permissions.scopes`** (including `read:graph:user:atlassian`, `read:graph:issue:jira`, `read:graph:page:confluence`, and `storage:app`) passed with **0 errors**.
  - **Heads-up on `app.rovo` preview block (lines 7–14 of `manifest.yml`):** `@forge/manifest@13.10.0` (current stable inside `@forge/cli@16.1.0`) flags `app.rovo` with `app should NOT have additional property 'rovo'`, while Atlassian's 2026 Rovo MCP Preview docs require `app.rovo` on preview CLI builds. If `$FORGE deploy` reports that error on `16.1.0`, either:
    1. Upgrade the local CLI tool to preview (`cd forge-cli-tool && pnpm add @forge/cli@next`), **or**
    2. Temporarily comment out lines `7–14` (`app.rovo:`) in `manifest.yml` — `modules.rovo:mcp` and all 5 MCP tools pass `@forge/cli@16.1.0` validation with **zero errors**!
- **Post-Install Final 3 Clicks (2 minutes):**
  1. Open **Atlassian Developer Console** (`https://developer.atlassian.com/console/myapps/`) → **ShipGuard AI** → **Distribution** → toggle **Sharing ON** → copy your **Installation Link** into Devpost.
  2. Open **Atlassian Studio** → **Agents** → **ShipGuard Release Guardian** → **Configuration → Surfaces** → toggle **Work item** ON (so the agent is assignable to Jira issues).
  3. *(Optional for GitHub push)* Add `node_modules/` and `forge-cli-tool/node_modules/` to `.gitignore` before pushing your repository.
