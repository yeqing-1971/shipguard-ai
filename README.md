# 🛡️ ShipGuard AI — Autonomous Release Readiness, Cycle Detection & Spec-Drift Guardian

> **Codegeist 2026 Submission** — *"Build with context. Ship with confidence."*
> **100% Runs on Atlassian Forge** (`nodejs24.x`, UI Kit `render: native`, `@forge/kvs`, `rovo:agent`, `rovo:mcp`, Teamwork Graph `requestTeamworkGraph`, Jira REST v3, Confluence REST v2). Zero external servers. Zero external egress.

---

## 🎯 Codegeist 2026 Track & Bonus Prize Alignment

| Track / Prize | Target | How ShipGuard AI Qualifies |
| :--- | :--- | :--- |
| **Main Category** ($15K / $8K / $5K) | **Apps for Software Teams** | Solves release-day blind spots: circular Jira dependency deadlocks, stale blockers, spec drift, bus-factor concentration, and executive sign-off pages. |
| **Bonus: Best Rovo Agents** ($1.5K) | `rovo:agent` (`shipguard-release-agent`) | Native **ShipGuard Release Guardian** agent with 5 deterministic Forge `action` tools + Work-Item assignable configuration in Rovo Studio. |
| **Bonus: Best Atlassian MCP App** ($1.5K) | `rovo:mcp` (`shipguard-mcp`) + `app.rovo` | Exposes all 5 ShipGuard actions as MCP tools (`shipgrd__*`) discoverable by Rovo Studio agents and external MCP clients (Cursor, Claude Desktop, VS Code). |
| **Bonus: Best Teamwork Graph Integration** ($1.5K) | `api.asUser().requestTeamworkGraph` | Traverses Jira work items + Confluence pages across Atlassian's Teamwork Graph (`read:graph:user:atlassian`, `read:graph:issue:jira`, `read:graph:page:confluence`) to detect **Spec-to-Ticket Drift** and missing rollback plans (with graceful Jira Remote Links fallback). |
| **Bonus: Best Marketplace Published App** ($1.5K) | Runs on Atlassian (Zero Egress) | Hosted 100% inside Forge (`@forge/kvs` + Forge Functions, no `permissions.external`), ready for Atlassian Marketplace review ticket submission. |

---

## 🧠 What ShipGuard AI Does

Most software teams discover release blockers **during** the release cut—after a circular `Blocks` deadlock, an untouched P0 ticket, or an outdated Confluence runbook has already stalled deployment.

ShipGuard AI turns organizational context across **Jira**, **Confluence**, **Teamwork Graph**, and **Rovo** into a deterministic, auditable **0–100 Release Confidence Score** and **`GO` / `CONDITIONAL_GO` / `NO_GO`** gate:

1. **Tarjan SCC Circular Dependency Detector (`src/analyzer.js`)** — Traverses Jira `Blocks` / `Is Blocked By` links across open release work items, identifies exact closed circular deadlocks (e.g., `PAY-104 -> PAY-109 -> PAY-112 -> PAY-104`), computes the longest blocking **Critical Path**, and calculates transitive **Downstream Blast Radius** per ticket.
2. **Teamwork Graph Spec-to-Ticket Drift Auditor (`src/atlassian-client.js`, `src/analyzer.js`)** — Uses `requestTeamworkGraph` + Confluence REST v2 to flag high-priority Jira tickets with **missing specs**, **stale specs** (updated > N days before ticket scope changes), or **missing rollback procedures**.
3. **Stale Blocker & Bus-Factor Radar** — Flags inactive blockers, unassigned P0/P1 work, and single-engineer workload concentration (`≥ 45%` of open release tickets), generating a ranked remediation roadmap with **projected score lift (`+X pts`)**.
4. **One-Click Safe Blocker Escalation (`escalate-stale-blockers`)** — Supports `dryRun: true` preview before applying the `shipguard-escalated` label and posting structured **ADF v1** remediation comments in Jira.
5. **Executive Confluence Sign-Off Generator (`publish-readiness-report`)** — Builds a schema-validated **Atlassian Document Format (ADF v1)** report (`src/adf.js`) with verdict panels, penalty tables, cycle diagnostics, and interactive `taskList` sign-off checklists, publishing directly via `POST /wiki/api/v2/pages` (`atlas_doc_format`) and saving snapshots to **Forge KVS** (`@forge/kvs`).

---

## 🏗️ Architecture & File Map

```text
codegeist-2026/
├── manifest.yml                  # 2026 Forge manifest (jira:projectPage, jira:issuePanel, rovo:agent, rovo:mcp, 5 actions, KVS + Teamwork Graph scopes)
├── package.json                  # Forge Node.js 24 ESM dependencies & test/simulator scripts
├── src/
│   ├── analyzer.js               # Pure deterministic Risk Scoring, Tarjan SCC Cycles, Critical Path, Spec Drift & Issue Radar
│   ├── adf.js                    # Pure Atlassian Document Format (ADF v1) Confluence Report & Jira Comment builders + validator
│   ├── storage-core.js           # Pure Forge KVS policy, audit snapshot & escalation log service
│   ├── storage.js                # Production `@forge/kvs` binding (`storage:app`)
│   ├── atlassian-client.js       # Production `@forge/api` client (Jira v3 `/search/jql`, Confluence v2 `/pages`, Teamwork Graph)
│   ├── rovo-core.js              # All 5 Rovo Agent & `rovo:mcp` tool implementations + MCP catalog
│   ├── rovo-actions.js           # Forge function entrypoints for `rovo:agent` and `rovo:mcp`
│   ├── index.js                  # Forge `@forge/resolver` entrypoint for UI Kit modules
│   ├── demo-data.js              # Realistic PAY v4.2 (`NO_GO`) & AUTH v2.1 (`GO`) datasets + mock client
│   └── frontend/
│       ├── index.jsx             # Native `@forge/react` UI Kit 2 Jira Project Page (`jira:projectPage`)
│       └── issue-panel.jsx       # Native `@forge/react` UI Kit 2 Jira Issue Panel (`jira:issuePanel`)
├── simulator/
│   ├── server.mjs                # Zero-dependency Node 24 local simulator server exercising real backend engines
│   └── public/index.html         # Interactive ADS-styled Release Cockpit, SVG Graph, Rovo/MCP Console & ADF Preview
├── tests/
│   └── analyzer.test.mjs         # Full automated `node --test` unit, manifest, ADF, Rovo/MCP & HTTP simulator suite
├── DEMO_SCRIPT.md                # 3-minute YouTube demo script tailored to all 5 Codegeist judging criteria
└── SUBMISSION_GUIDE.md           # Step-by-step Forge deploy, Studio setup & Devpost submission checklist
```

---

## ⚡ Quick Local Verification (Zero Dependencies Required)

Run syntax verification, automated unit/integration tests, and the live interactive Simulator immediately with Node 24:

```bash
# 1. Verify syntax across all JS/MJS modules
npm run check

# 2. Run the full automated unit + manifest + HTTP simulator test suite
npm test

# 3. Launch the live interactive Simulator & Rovo/MCP Demo Console at http://127.0.0.1:4260
npm run simulate
```

---

## 🚀 Deploy to Atlassian Cloud (Forge CLI)

See [SUBMISSION_GUIDE.md](./SUBMISSION_GUIDE.md) for the complete 5-minute walkthrough covering `forge register`, `forge lint`, `forge deploy`, `forge install` (Jira + Confluence), enabling the assignable Work-Item surface in Rovo Studio, and submitting to Devpost before **December 22, 2026 12:00 PM PT**.
