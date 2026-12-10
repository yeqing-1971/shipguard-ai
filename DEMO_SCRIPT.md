# 🎬 ShipGuard AI — 3-Minute Codegeist 2026 Demo Video Script

> **Target Length:** 2:55 (well under Codegeist 2026's 5-minute YouTube limit)
> **Judging Criteria Covered (5 × 20%):** Technological Implementation • Design • Potential Impact • Innovation/Idea • Presentation
> **Theme Hook:** *"Build with context. Ship with confidence."*

---

### [0:00 – 0:25] The Problem & Theme Hook (*Potential Impact + Innovation*)
- **Screen:** Split visual of a Jira board with 11 open tickets, a hidden 3-way `Blocks` cycle, and an outdated Confluence architecture spec.
- **Narration:**
  > "Every engineering team knows release-day anxiety: your Jira board looks 70% green, yet hidden inside your issue links is a circular dependency deadlock, three stale P0 blockers, and a Confluence runbook that hasn't been touched in two weeks—with no rollback plan.
  > Meet **ShipGuard AI**—an autonomous Release Readiness Guardian built **100% on Atlassian Forge** with **Rovo Agents**, **`rovo:mcp`**, and **Atlassian Teamwork Graph** so software teams truly *build with context and ship with confidence*."

### [0:25 – 1:05] Native Jira Project Cockpit & Tarjan Cycle Detection (*Design + Tech Implementation*)
- **Screen:** Open **ShipGuard AI** inside Jira (`jira:projectPage` rendered natively with `@forge/react` UI Kit 2 — or open the live Simulator Control Center for clear SVG dependency graph zoom).
- **Actions:**
  1. Show the red **NO-GO — Confidence Score 10/100** banner on **Payments Core Platform (`v4.2`)** with exact hard-stop triggers and penalty breakdown.
  2. Click into **Dependency Cycles** — highlight the Tarjan Strongly Connected Components output catching the exact 3-ticket deadlock: `PAY-104 -> PAY-109 -> PAY-112 -> PAY-104`, plus the 6-hop Critical Path.
  3. Click **Teamwork Graph Spec Drift** — show `requestTeamworkGraph` linking Jira work items to Confluence design specs and flagging `PAY-104` (14-day stale spec + missing rollback plan) and `PAY-112` (P0 ticket with zero linked spec).
- **Narration:**
  > "Unlike shallow LLM wrappers, ShipGuard runs deterministic graph analysis directly inside Forge's Node.js 24 serverless runtime—zero external servers, zero egress, 100% Runs on Atlassian. It runs Tarjan's algorithm to catch circular deadlocks, computes transitive blast radius, and queries Atlassian's Teamwork Graph to detect spec-to-ticket drift and missing rollback plans."

### [1:05 – 1:30] In-Context Jira Issue Panel Radar (*Design*)
- **Screen:** Open Jira ticket **`PAY-104`** (or click `PAY-104` in the graph) showing **`ShipGuard Blocker & Drift Radar`** (`jira:issuePanel`).
- **Narration:**
  > "Developers don't even have to leave their ticket. Right inside the Jira Issue View, ShipGuard's native Issue Panel warns the assignee that `PAY-104` sits inside a circular deadlock, blocks 5 downstream tickets, and has a drifted Confluence spec."

### [1:30 – 2:15] Autonomous Rovo Agent + `rovo:mcp` Remediation (*Innovation + Bonus Prizes*)
- **Screen:** Open **Rovo Chat** (selecting **ShipGuard Release Guardian**) — and briefly flash the `rovo:mcp` tool catalog (`shipgrd__analyze-release-readiness`, `shipgrd__detect-dependency-cycles`, `shipgrd__audit-spec-drift`, `shipgrd__escalate-stale-blockers`, `shipgrd__publish-readiness-report`) connected in Rovo Studio / Cursor MCP client!
- **Actions:**
  1. Ask: *"Preview stale blocker escalations for PAY v4.2."* -> Show safe `dryRun: true` preview listing `PAY-104`, `PAY-109`, `PAY-112`.
  2. Ask: *"Execute live escalation now."* -> Show ShipGuard adding the `shipguard-escalated` label and posting structured **ADF v1** nudge comments in Jira, lifting the score immediately!
  3. Ask: *"Publish an executive Release Readiness Sign-Off Report to Confluence space ENG."*
- **Narration:**
  > "ShipGuard exposes all five deterministic actions both to our assignable **Rovo Release Guardian** agent and over **`rovo:mcp`** so Rovo Studio agents or IDE clients like Cursor can query release risk directly. With human-in-the-loop dry-run previews, Rovo safely escalates stale blockers with structured ADF comments and publishes an audit-ready sign-off report straight to Confluence."

### [2:15 – 2:40] Generated Confluence ADF v1 Sign-Off Page & Forge KVS History (*Tech Implementation*)
- **Screen:** Switch to the newly published Confluence page (created via `POST /wiki/api/v2/pages` with `atlas_doc_format`): show the color-coded verdict panel, deterministic scorecard table, cycle table, and interactive sign-off checklist (`taskList`). Briefly show the **Forge KVS** audit history and switching to **Identity SDK (`AUTH v2.1`)** scoring **100/100 GO**.
- **Narration:**
  > "Every report is generated in native Atlassian Document Format v1 and every audit snapshot and release gate policy is persisted inside Atlassian's hosted Forge Key-Value Store (`@forge/kvs`). Compare that to our clean `AUTH v2.1` release—100 out of 100, cleared for launch."

### [2:40 – 2:55] Close (*Presentation*)
- **Screen:** Architecture slide showing `Jira + Confluence + Teamwork Graph + Rovo Agent + rovo:mcp + Forge KVS — 100% Runs on Atlassian`.
- **Narration:**
  > "ShipGuard AI: deterministic engineering rigor meets Atlassian Teamwork Graph context and autonomous Rovo & MCP workflows—built 100% on Forge. Build with context. Ship with confidence. Thanks for watching!"
