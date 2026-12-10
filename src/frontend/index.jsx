import React, { useState, useEffect, useCallback } from 'react';
import { invoke } from '@forge/bridge';
import ForgeReconciler, {
  Badge,
  Box,
  Button,
  ButtonGroup,
  Code,
  DynamicTable,
  Heading,
  Inline,
  Label,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Spinner,
  Stack,
  Strong,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Text,
  Textfield,
  useProductContext,
} from '@forge/react';

function decisionAppearance(decision) {
  if (decision === 'GO') return { section: 'success', lozenge: 'success', label: 'GO — READY TO SHIP' };
  if (decision === 'CONDITIONAL_GO') {
    return { section: 'warning', lozenge: 'moved', label: 'CONDITIONAL GO' };
  }
  return { section: 'error', lozenge: 'removed', label: 'NO-GO — BLOCKED' };
}

function severityAppearance(severity) {
  if (severity === 'CRITICAL') return 'removed';
  if (severity === 'HIGH') return 'moved';
  if (severity === 'MEDIUM') return 'inprogress';
  return 'default';
}

export const App = () => {
  const context = useProductContext();
  const projectKey = context?.extension?.project?.key || '';

  const [fixVersion, setFixVersion] = useState('');
  const [spaceKey, setSpaceKey] = useState('ENG');
  const [audit, setAudit] = useState(null);
  const [history, setHistory] = useState([]);
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [banner, setBanner] = useState(null);
  const [error, setError] = useState(null);

  const loadAudit = useCallback(
    async (overrideFixVersion) => {
      setLoading(true);
      setError(null);
      try {
        const versionArg = overrideFixVersion !== undefined ? overrideFixVersion : fixVersion;
        const [auditRes, savedPolicy] = await Promise.all([
          invoke('getReleaseAudit', {
            projectKey: projectKey || undefined,
            fixVersion: versionArg || undefined,
          }),
          invoke('getPolicy', { projectKey: projectKey || undefined }),
        ]);
        setAudit(auditRes.audit);
        setHistory(auditRes.history || []);
        setPolicy(savedPolicy);
        if (savedPolicy?.defaultConfluenceSpaceKey) {
          setSpaceKey(savedPolicy.defaultConfluenceSpaceKey);
        }
      } catch (err) {
        setError(err?.message || 'Failed to compute release readiness audit.');
      } finally {
        setLoading(false);
      }
    },
    [projectKey, fixVersion]
  );

  useEffect(() => {
    if (context) {
      loadAudit();
    }
  }, [context, loadAudit]);

  const handleEscalate = async (dryRun) => {
    setActionBusy(true);
    setBanner(null);
    try {
      const res = await invoke('escalateBlockers', {
        projectKey: projectKey || undefined,
        fixVersion: fixVersion || undefined,
        dryRun,
      });
      setBanner({
        appearance: dryRun ? 'information' : 'success',
        title: dryRun ? 'Dry-Run Escalation Preview' : 'Stale Blockers Escalated',
        text: res.summary,
      });
      if (!dryRun) {
        await loadAudit();
      }
    } catch (err) {
      setBanner({ appearance: 'error', title: 'Escalation Failed', text: err?.message || String(err) });
    } finally {
      setActionBusy(false);
    }
  };

  const handlePublishReport = async () => {
    setActionBusy(true);
    setBanner(null);
    try {
      const res = await invoke('publishConfluenceReport', {
        projectKey: projectKey || undefined,
        fixVersion: fixVersion || undefined,
        spaceKey: spaceKey || undefined,
      });
      setBanner({
        appearance: 'success',
        title: 'Confluence Sign-Off Report Published (ADF v1)',
        text: res.summary,
      });
      await loadAudit();
    } catch (err) {
      setBanner({ appearance: 'error', title: 'Publish Failed', text: err?.message || String(err) });
    } finally {
      setActionBusy(false);
    }
  };

  const handleSavePolicy = async () => {
    if (!policy) return;
    setActionBusy(true);
    setBanner(null);
    try {
      const saved = await invoke('savePolicy', {
        projectKey: projectKey || undefined,
        policy: { ...policy, defaultConfluenceSpaceKey: spaceKey },
      });
      setPolicy(saved);
      setBanner({
        appearance: 'success',
        title: 'Release Gate Policy Saved to Forge KVS',
        text: `Stale threshold: ${saved.staleDays}d • Spec drift: ${saved.specDriftDays}d • GO threshold: ${saved.goScoreThreshold}/100`,
      });
      await loadAudit();
    } catch (err) {
      setBanner({ appearance: 'error', title: 'Policy Save Failed', text: err?.message || String(err) });
    } finally {
      setActionBusy(false);
    }
  };

  if (loading && !audit) {
    return (
      <Box padding="space.400">
        <Inline space="space.200" alignBlock="center">
          <Spinner size="medium" />
          <Text>Auditing Jira dependencies, Teamwork Graph specs, and release risks...</Text>
        </Inline>
      </Box>
    );
  }

  const verdict = audit ? decisionAppearance(audit.decision) : decisionAppearance('NO_GO');

  const staleHead = {
    cells: [
      { key: 'key', content: 'Issue', isSortable: true },
      { key: 'summary', content: 'Summary' },
      { key: 'owner', content: 'Assignee' },
      { key: 'inactive', content: 'Inactive', isSortable: true },
      { key: 'blast', content: 'Blast Radius', isSortable: true },
      { key: 'status', content: 'Escalation' },
    ],
  };

  const staleRows = (audit?.staleBlockers || []).map((b) => ({
    key: b.key,
    cells: [
      { key: 'key', content: <Code>{b.key}</Code> },
      { key: 'summary', content: <Text>{b.summary}</Text> },
      { key: 'owner', content: <Text>{b.assignee}</Text> },
      { key: 'inactive', content: <Lozenge appearance="moved">{b.inactiveDays}d</Lozenge> },
      { key: 'blast', content: <Badge appearance="important">{b.downstreamBlocked}</Badge> },
      {
        key: 'status',
        content: (
          <Lozenge appearance={b.alreadyEscalated ? 'inprogress' : 'removed'}>
            {b.alreadyEscalated ? 'Escalated' : 'Action Needed'}
          </Lozenge>
        ),
      },
    ],
  }));

  const driftHead = {
    cells: [
      { key: 'issue', content: 'Issue' },
      { key: 'type', content: 'Drift Finding' },
      { key: 'severity', content: 'Severity' },
      { key: 'page', content: 'Linked Confluence Spec' },
      { key: 'rec', content: 'Recommendation' },
    ],
  };

  const driftRows = (audit?.specDrift?.findings || []).map((f, idx) => ({
    key: `${f.issueKey}-${idx}`,
    cells: [
      { key: 'issue', content: <Code>{f.issueKey}</Code> },
      { key: 'type', content: <Text>{f.driftType.replaceAll('_', ' ')}</Text> },
      { key: 'severity', content: <Lozenge appearance={severityAppearance(f.severity)}>{f.severity}</Lozenge> },
      { key: 'page', content: <Text>{f.pageTitle || 'No linked spec'}</Text> },
      { key: 'rec', content: <Text>{f.recommendation}</Text> },
    ],
  }));

  const historyHead = {
    cells: [
      { key: 'time', content: 'Timestamp' },
      { key: 'ver', content: 'Fix Version' },
      { key: 'decision', content: 'Verdict' },
      { key: 'score', content: 'Score' },
      { key: 'trigger', content: 'Trigger' },
    ],
  };

  const historyRows = history.map((h) => ({
    key: h.id,
    cells: [
      { key: 'time', content: <Text>{String(h.timestamp).slice(0, 19).replace('T', ' ')}</Text> },
      { key: 'ver', content: <Text>{h.fixVersion}</Text> },
      {
        key: 'decision',
        content: <Lozenge appearance={decisionAppearance(h.decision).lozenge}>{h.decision}</Lozenge>,
      },
      { key: 'score', content: <Strong>{h.confidenceScore}/100</Strong> },
      { key: 'trigger', content: <Code>{h.trigger}</Code> },
    ],
  }));

  return (
    <Box padding="space.300">
      <Stack space="space.300">
        <Inline spread="space-between" alignBlock="center">
          <Stack space="space.050">
            <Heading as="h1">ShipGuard AI — Release Readiness Cockpit</Heading>
            <Text>
              Runs on Atlassian Forge • Rovo Release Guardian • <Code>rovo:mcp</Code> • Teamwork Graph Context
            </Text>
          </Stack>
          <ButtonGroup>
            <Button appearance="subtle" onClick={() => loadAudit()} isDisabled={loading || actionBusy}>
              Refresh Audit
            </Button>
            <Button appearance="default" onClick={() => handleEscalate(true)} isDisabled={actionBusy}>
              Preview Escalations
            </Button>
            <Button appearance="warning" onClick={() => handleEscalate(false)} isDisabled={actionBusy}>
              Escalate Stale Blockers
            </Button>
            <Button appearance="primary" onClick={handlePublishReport} isDisabled={actionBusy}>
              Publish Confluence Sign-Off
            </Button>
          </ButtonGroup>
        </Inline>

        <Inline space="space.200" alignBlock="end">
          <Stack space="space.050">
            <Label labelFor="fix-version-input">Fix Version Scope (optional)</Label>
            <Textfield
              id="fix-version-input"
              placeholder="e.g. v4.2 (leave empty for active scope)"
              value={fixVersion}
              onChange={(e) => setFixVersion(e.target.value)}
            />
          </Stack>
          <Stack space="space.050">
            <Label labelFor="space-key-input">Confluence Sign-Off Space Key</Label>
            <Textfield
              id="space-key-input"
              placeholder="e.g. ENG"
              value={spaceKey}
              onChange={(e) => setSpaceKey(e.target.value)}
            />
          </Stack>
          <Button appearance="default" onClick={() => loadAudit(fixVersion)} isDisabled={loading}>
            Apply Scope
          </Button>
        </Inline>

        {error && (
          <SectionMessage appearance="error" title="Audit Error">
            <Text>{error}</Text>
          </SectionMessage>
        )}

        {banner && (
          <SectionMessage appearance={banner.appearance} title={banner.title}>
            <Text>{banner.text}</Text>
          </SectionMessage>
        )}

        {audit && (
          <>
            <SectionMessage appearance={verdict.section} title={`${verdict.label} — Confidence Score ${audit.confidenceScore}/100`}>
              <Stack space="space.100">
                <ProgressBar
                  value={audit.confidenceScore / 100}
                  appearance={audit.decision === 'GO' ? 'success' : 'default'}
                />
                <Text>
                  Project <Strong>{audit.projectKey}</Strong> ({audit.fixVersion}) • Completion{' '}
                  <Strong>{audit.metrics.completionPct}%</Strong> ({audit.metrics.doneIssues}/{audit.metrics.totalIssues}{' '}
                  done) • Cycles: <Strong>{audit.metrics.cycleCount}</Strong> • Stale Blockers:{' '}
                  <Strong>{audit.metrics.staleBlockerCount}</Strong> • Spec Drift:{' '}
                  <Strong>{audit.metrics.specDriftCount}</Strong>
                </Text>
                {audit.hardStopReasons.length > 0 && (
                  <Text>
                    <Strong>Hard-Stop Gate Triggers:</Strong> {audit.hardStopReasons.join(' • ')}
                  </Text>
                )}
              </Stack>
            </SectionMessage>

            <Tabs id="shipguard-tabs">
              <TabList>
                <Tab>Blockers & Remediation ({audit.staleBlockers.length})</Tab>
                <Tab>Dependency Cycles ({audit.graph.cycles.length})</Tab>
                <Tab>Teamwork Graph Spec Drift ({audit.specDrift.totalDriftFindings})</Tab>
                <Tab>Audit History & Policy ({history.length})</Tab>
              </TabList>

              <TabPanel>
                <Box paddingBlockStart="space.200">
                  <Stack space="space.250">
                    <DynamicTable
                      caption="Stale & High-Blast-Radius Blockers"
                      head={staleHead}
                      rows={staleRows}
                      emptyView="No stale blockers detected within the configured policy window."
                    />
                    <Heading as="h3">Ranked Remediation Roadmap (Projected Score Lift)</Heading>
                    {audit.remediations.slice(0, 6).map((item) => (
                      <SectionMessage
                        key={item.id}
                        appearance={item.priority === 'P0' ? 'error' : 'warning'}
                        title={`[${item.priority} | +${item.estimatedScoreLift} pts] ${item.title}`}
                      >
                        <Text>{item.actionableHint}</Text>
                      </SectionMessage>
                    ))}
                  </Stack>
                </Box>
              </TabPanel>

              <TabPanel>
                <Box paddingBlockStart="space.200">
                  <Stack space="space.200">
                    <Text>
                      <Strong>Longest Critical Path ({audit.graph.criticalPathDepth} hops):</Strong>{' '}
                      <Code>
                        {audit.graph.criticalPath.length > 0
                          ? audit.graph.criticalPath.join(' -> ')
                          : 'No active blocking chains'}
                      </Code>
                    </Text>
                    {audit.graph.cycles.length === 0 ? (
                      <SectionMessage appearance="success" title="Zero Circular Deadlocks">
                        <Text>Tarjan SCC verification confirmed the release dependency graph is acyclic.</Text>
                      </SectionMessage>
                    ) : (
                      audit.graph.cycles.map((c) => (
                        <SectionMessage
                          key={c.id}
                          appearance="error"
                          title={`${c.id} (${c.severity}) — Circular Dependency Deadlock`}
                        >
                          <Text>
                            <Code>{c.chainLabel}</Code>
                          </Text>
                        </SectionMessage>
                      ))
                    )}
                  </Stack>
                </Box>
              </TabPanel>

              <TabPanel>
                <Box paddingBlockStart="space.200">
                  <Stack space="space.200">
                    <Text>
                      Context Source: <Code>{audit.teamworkGraphMeta.source}</Code> • Traversed Graph Edges:{' '}
                      <Strong>{audit.teamworkGraphMeta.traversedEdges}</Strong> • Linked Pages:{' '}
                      <Strong>{audit.teamworkGraphMeta.linkedPagesDiscovered}</Strong>
                    </Text>
                    <DynamicTable
                      caption="Teamwork Graph Spec-to-Ticket Drift Findings"
                      head={driftHead}
                      rows={driftRows}
                      emptyView="All high-priority Jira tickets have aligned Confluence specs and rollback plans."
                    />
                  </Stack>
                </Box>
              </TabPanel>

              <TabPanel>
                <Box paddingBlockStart="space.200">
                  <Stack space="space.250">
                    {policy && (
                      <Inline space="space.200" alignBlock="end">
                        <Stack space="space.050">
                          <Label labelFor="policy-stale">Stale Blocker Days</Label>
                          <Textfield
                            id="policy-stale"
                            value={String(policy.staleDays)}
                            onChange={(e) => setPolicy({ ...policy, staleDays: Number(e.target.value) || 4 })}
                          />
                        </Stack>
                        <Stack space="space.050">
                          <Label labelFor="policy-drift">Spec Drift Days</Label>
                          <Textfield
                            id="policy-drift"
                            value={String(policy.specDriftDays)}
                            onChange={(e) => setPolicy({ ...policy, specDriftDays: Number(e.target.value) || 7 })}
                          />
                        </Stack>
                        <Stack space="space.050">
                          <Label labelFor="policy-go">GO Score Threshold</Label>
                          <Textfield
                            id="policy-go"
                            value={String(policy.goScoreThreshold)}
                            onChange={(e) => setPolicy({ ...policy, goScoreThreshold: Number(e.target.value) || 80 })}
                          />
                        </Stack>
                        <Button appearance="primary" onClick={handleSavePolicy} isDisabled={actionBusy}>
                          Save Policy to Forge KVS
                        </Button>
                      </Inline>
                    )}
                    <DynamicTable
                      caption="Persisted Forge KVS Audit History"
                      head={historyHead}
                      rows={historyRows}
                      emptyView="No historical snapshots recorded yet."
                    />
                  </Stack>
                </Box>
              </TabPanel>
            </Tabs>
          </>
        )}
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
