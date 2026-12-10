import React, { useState, useEffect } from 'react';
import { invoke } from '@forge/bridge';
import ForgeReconciler, {
  Badge,
  Box,
  Code,
  Heading,
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Strong,
  Text,
  useProductContext,
} from '@forge/react';

function riskAppearance(level) {
  if (level === 'CRITICAL') return { section: 'error', lozenge: 'removed' };
  if (level === 'HIGH') return { section: 'warning', lozenge: 'moved' };
  if (level === 'MEDIUM') return { section: 'information', lozenge: 'inprogress' };
  return { section: 'success', lozenge: 'success' };
}

const IssueRadarPanel = () => {
  const context = useProductContext();
  const issueKey = context?.extension?.issue?.key;
  const projectKey = context?.extension?.project?.key;

  const [radar, setRadar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!issueKey) return;
    setLoading(true);
    invoke('getIssueRadar', { issueKey, projectKey })
      .then((res) => {
        setRadar(res);
        setLoading(false);
      })
      .catch((err) => {
        setError(err?.message || 'Unable to inspect release risk for this issue.');
        setLoading(false);
      });
  }, [issueKey, projectKey]);

  if (loading) {
    return (
      <Box padding="space.150">
        <Inline space="space.150" alignBlock="center">
          <Spinner size="small" />
          <Text>Computing ShipGuard blocker blast radius & Teamwork Graph spec drift...</Text>
        </Inline>
      </Box>
    );
  }

  if (error) {
    return (
      <SectionMessage appearance="error" title="ShipGuard Radar Error">
        <Text>{error}</Text>
      </SectionMessage>
    );
  }

  if (!radar) return null;

  const style = riskAppearance(radar.riskLevel);

  return (
    <Box padding="space.150">
      <Stack space="space.200">
        <Inline spread="space-between" alignBlock="center">
          <Inline space="space.100" alignBlock="center">
            <Heading as="h4">ShipGuard Release Risk</Heading>
            <Lozenge appearance={style.lozenge}>{radar.riskLevel} RISK</Lozenge>
            {radar.onCriticalPath && <Lozenge appearance="moved">CRITICAL PATH</Lozenge>}
          </Inline>
          <Text>
            Release Gate: <Strong>{radar.releaseDecision}</Strong> ({radar.releaseConfidenceScore}/100)
          </Text>
        </Inline>

        <Inline space="space.300">
          <Text>
            Downstream Blast Radius: <Badge appearance="important">{radar.downstreamBlockedCount}</Badge>
          </Text>
          <Text>
            Blocks: <Code>{radar.directBlocks.length > 0 ? radar.directBlocks.join(', ') : 'None'}</Code>
          </Text>
          <Text>
            Blocked By: <Code>{radar.blockedBy.length > 0 ? radar.blockedBy.join(', ') : 'None'}</Code>
          </Text>
        </Inline>

        {radar.riskFactors.length > 0 ? (
          <SectionMessage appearance={style.section} title={`Detected Risk Signals for ${radar.issueKey}`}>
            <Stack space="space.075">
              {radar.riskFactors.map((factor, idx) => (
                <Text key={idx}>• {factor}</Text>
              ))}
            </Stack>
          </SectionMessage>
        ) : (
          <SectionMessage appearance="success" title={`${radar.issueKey} is Release-Healthy`}>
            <Text>No circular dependencies, stale SLA breaches, or Confluence spec drift detected.</Text>
          </SectionMessage>
        )}

        {radar.driftFindings.length > 0 && (
          <Stack space="space.075">
            <Strong>Teamwork Graph Spec-Drift Findings:</Strong>
            {radar.driftFindings.map((d, idx) => (
              <Text key={idx}>
                • [{d.driftType.replaceAll('_', ' ')}] {d.recommendation}
              </Text>
            ))}
          </Stack>
        )}
      </Stack>
    </Box>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <IssueRadarPanel />
  </React.StrictMode>
);
