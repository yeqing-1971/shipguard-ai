/**
 * ShipGuard AI — Atlassian Document Format (ADF v1) Builder & Validator
 *
 * Generates schema-valid ADF documents for:
 *   1. Confluence REST API v2 `POST /wiki/api/v2/pages` (`representation: "atlas_doc_format"`)
 *   2. Jira REST API v3 `POST /rest/api/3/issue/{key}/comment`
 */

function textNode(text, marks = []) {
  const node = { type: 'text', text: String(text ?? '') };
  if (marks.length > 0) node.marks = marks;
  return node;
}

function paragraph(...content) {
  return {
    type: 'paragraph',
    content: content.length > 0 ? content : [textNode('')],
  };
}

function heading(level, text) {
  return {
    type: 'heading',
    attrs: { level },
    content: [textNode(text)],
  };
}

function statusNode(text, color = 'neutral') {
  return {
    type: 'status',
    attrs: {
      text: String(text),
      color,
      localId: `sg-${String(text).toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
    },
  };
}

function tableCell(content, isHeader = false) {
  return {
    type: isHeader ? 'tableHeader' : 'tableCell',
    attrs: {},
    content: Array.isArray(content) ? content : [paragraph(textNode(content))],
  };
}

function buildTable(headers, rows) {
  return {
    type: 'table',
    attrs: { isNumberColumnEnabled: false, layout: 'default' },
    content: [
      {
        type: 'tableRow',
        content: headers.map((h) => tableCell([paragraph(textNode(h, [{ type: 'strong' }]))], true)),
      },
      ...rows.map((row) => ({
        type: 'tableRow',
        content: row.map((cell) =>
          typeof cell === 'object' && cell !== null && cell.type
            ? tableCell([cell], false)
            : tableCell(cell, false)
        ),
      })),
    ],
  };
}

function decisionStyling(decision) {
  if (decision === 'GO') return { panelType: 'success', statusColor: 'green', label: 'GO — READY TO SHIP' };
  if (decision === 'CONDITIONAL_GO') {
    return { panelType: 'warning', statusColor: 'yellow', label: 'CONDITIONAL GO — MITIGATIONS REQUIRED' };
  }
  return { panelType: 'error', statusColor: 'red', label: 'NO-GO — RELEASE BLOCKED' };
}

/**
 * Builds an executive Confluence Release Readiness Sign-Off Report in ADF v1.
 */
export function buildReadinessReportAdf(audit) {
  const style = decisionStyling(audit.decision);
  const content = [];

  content.push(
    heading(1, `ShipGuard AI Release Readiness Report — ${audit.projectName} (${audit.fixVersion})`)
  );

  // Executive Gate Panel
  const summaryLines = [
    paragraph(
      textNode('Release Gate Verdict: ', [{ type: 'strong' }]),
      statusNode(style.label, style.statusColor),
      textNode(`   |   Confidence Score: ${audit.confidenceScore} / 100`, [{ type: 'strong' }])
    ),
    paragraph(
      textNode(
        `Project: ${audit.projectKey}  •  Fix Version: ${audit.fixVersion}  •  Completion: ${audit.metrics.completionPct}% (${audit.metrics.doneIssues}/${audit.metrics.totalIssues} done)  •  Audited: ${audit.generatedAt}`
      )
    ),
  ];

  if (audit.hardStopReasons?.length > 0) {
    summaryLines.push(
      paragraph(
        textNode('Hard-Stop Gate Triggers: ', [{ type: 'strong' }]),
        textNode(audit.hardStopReasons.join(' • '))
      )
    );
  }

  content.push({
    type: 'panel',
    attrs: { panelType: style.panelType },
    content: summaryLines,
  });

  // Scorecard Breakdown Table
  content.push(heading(2, '1. Deterministic Risk Scorecard Breakdown'));
  content.push(
    buildTable(
      ['Risk Dimension', 'Observed Signal', 'Score Penalty'],
      [
        ['Dependency Cycles (Tarjan SCC)', `${audit.metrics.cycleCount} circular deadlock(s)`, `-${audit.penalties.dependencyCycles} pts`],
        ['Unresolved Critical / P0 Blockers', `${audit.metrics.criticalOpenCount} open P0/Blocker(s)`, `-${audit.penalties.criticalOpenBlockers} pts`],
        ['Stale Blockers', `${audit.metrics.staleBlockerCount} stale issue(s) (≥ ${audit.policy.staleDays}d)`, `-${audit.penalties.staleBlockers} pts`],
        ['Teamwork Graph Spec Drift', `${audit.metrics.specDriftCount} stale/missing spec or rollback issue(s)`, `-${audit.penalties.specDrift} pts`],
        ['Ownership & Bus-Factor Risk', `${audit.metrics.unassignedHighRiskCount} unassigned P0/P1, ${audit.busFactorRisks.length} bottleneck owner(s)`, `-${audit.penalties.ownershipAndBusFactor} pts`],
        ['Critical Path Depth', `${audit.metrics.criticalPathDepth} chained open ticket(s)`, `-${audit.penalties.criticalPathDepth} pts`],
        ['Incomplete Scope Pressure', `${audit.metrics.completionPct}% complete`, `-${audit.penalties.incompleteScope} pts`],
      ]
    )
  );

  // Dependency Cycles & Critical Path
  content.push(heading(2, '2. Dependency Cycles & Critical Path'));
  if (audit.graph.cycles.length > 0) {
    content.push(
      buildTable(
        ['Cycle ID', 'Circular Blocker Chain', 'Severity'],
        audit.graph.cycles.map((c) => [
          c.id,
          c.chainLabel,
          paragraph(statusNode(c.severity, c.severity === 'CRITICAL' ? 'red' : 'yellow')),
        ])
      )
    );
  } else {
    content.push(paragraph(textNode('No circular blocking dependencies detected in open release scope.')));
  }

  content.push(
    paragraph(
      textNode('Longest Blocking Chain (Critical Path): ', [{ type: 'strong' }]),
      textNode(
        audit.graph.criticalPath.length > 0 ? audit.graph.criticalPath.join(' -> ') : 'None (no active blocking chains)'
      )
    )
  );

  // Stale Blockers
  content.push(heading(2, '3. Stale Blockers Requiring Escalation'));
  if (audit.staleBlockers.length > 0) {
    content.push(
      buildTable(
        ['Issue', 'Summary', 'Owner', 'Inactive', 'Blast Radius', 'Status'],
        audit.staleBlockers.map((b) => [
          b.key,
          b.summary,
          b.assignee,
          `${b.inactiveDays}d`,
          `${b.downstreamBlocked} blocked`,
          paragraph(statusNode(b.alreadyEscalated ? 'ESCALATED' : 'NEEDS ACTION', b.alreadyEscalated ? 'blue' : 'red')),
        ])
      )
    );
  } else {
    content.push(paragraph(textNode('All active blockers have been updated within the configured SLA window.')));
  }

  // Teamwork Graph Spec Drift
  content.push(heading(2, '4. Teamwork Graph Spec-to-Ticket Drift Audit'));
  if (audit.specDrift.findings.length > 0) {
    content.push(
      buildTable(
        ['Issue', 'Drift Type', 'Linked Confluence Doc', 'Recommendation'],
        audit.specDrift.findings.map((f) => [
          f.issueKey,
          f.driftType.replaceAll('_', ' '),
          f.pageTitle || 'None linked',
          f.recommendation,
        ])
      )
    );
  } else {
    content.push(
      paragraph(
        textNode('All high-priority Jira tickets have up-to-date Confluence specs and verified rollback plans.')
      )
    );
  }

  // Actionable Remediation Checklist
  content.push(heading(2, '5. Prioritized Remediation Sign-Off Checklist'));
  if (audit.remediations.length > 0) {
    content.push({
      type: 'taskList',
      attrs: { localId: 'shipguard-remediation-list' },
      content: audit.remediations.map((item, idx) => ({
        type: 'taskItem',
        attrs: { localId: `sg-task-${idx + 1}`, state: 'TODO' },
        content: [
          textNode(`[${item.priority} | +${item.estimatedScoreLift} pts] ${item.title} — `, [{ type: 'strong' }]),
          textNode(item.actionableHint),
        ],
      })),
    });
  } else {
    content.push(paragraph(textNode('No blocking remediations remain. Release is cleared for deployment sign-off.')));
  }

  // Provenance Footer
  content.push({ type: 'rule' });
  content.push(
    paragraph(
      textNode('Generated autonomously by ShipGuard AI (Runs on Atlassian Forge • Rovo Agent • rovo:mcp • Teamwork Graph).', [
        { type: 'em' },
      ])
    )
  );

  return {
    version: 1,
    type: 'doc',
    content,
  };
}

/**
 * Builds a structured Jira comment in ADF v1 when escalating a stale blocker.
 */
export function buildEscalationCommentAdf(blocker, audit) {
  return {
    version: 1,
    type: 'doc',
    content: [
      {
        type: 'panel',
        attrs: { panelType: 'warning' },
        content: [
          paragraph(
            textNode('ShipGuard AI Release Blocker Escalation  ', [{ type: 'strong' }]),
            statusNode(audit.decision, audit.decision === 'NO_GO' ? 'red' : 'yellow')
          ),
          paragraph(
            textNode(
              `This work item is impacting release "${audit.fixVersion}" (${audit.projectKey}, Confidence Score: ${audit.confidenceScore}/100).`
            )
          ),
        ],
      },
      paragraph(textNode('Detected Risk Signals: ', [{ type: 'strong' }]), textNode(blocker.reason)),
      paragraph(
        textNode('Next Steps: ', [{ type: 'strong' }]),
        textNode(
          blocker.inCycle
            ? 'Break the circular blocking dependency or post an ETA update within 24 hours so downstream work can proceed.'
            : 'Post a status update, unblock downstream tickets, or reassign ownership if blocked externally.'
        )
      ),
    ],
  };
}

/**
 * Validates that an object conforms to core Atlassian Document Format v1 invariants.
 */
export function validateAdfDocument(doc) {
  const errors = [];
  if (!doc || typeof doc !== 'object') {
    return { valid: false, errors: ['ADF document must be a non-null object'] };
  }
  if (doc.version !== 1) errors.push('ADF version must equal 1');
  if (doc.type !== 'doc') errors.push('ADF root type must equal "doc"');
  if (!Array.isArray(doc.content) || doc.content.length === 0) {
    errors.push('ADF content must be a non-empty array');
  } else {
    for (let i = 0; i < doc.content.length; i += 1) {
      const node = doc.content[i];
      if (!node || typeof node.type !== 'string') {
        errors.push(`Invalid node at content[${i}]`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}
