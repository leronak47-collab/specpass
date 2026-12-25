import { runCrossModelVerification } from './verifier.js';

/**
 * ROCKETS Persistent QA Agent Runner
 * R - Responsibility
 * O - Operations / Scope
 * C - Cadence / Triggers
 * K - Key Result
 * E - Engagement (quiet on pass, escalate only on exception)
 * T - Term
 * S - Status (active / paused)
 */
export const DEFAULT_ROCKETS_AGENTS = [
  {
    id: 'ag-preship',
    name: 'AS9102 Pre-Ship Auditor',
    responsibility: 'Verify every outgoing FAI/PPAP packet before shipping dock release',
    operations: 'Ingest CMM CSV + PDF drawing + MTC; run cross-model audit loop',
    cadence: 'On CMM batch completion or file drop',
    keyResult: '0 rejected shipments at OEM incoming inspection',
    engagement: 'Silent on 100% pass; immediate escalation on out-of-spec',
    term: 'Ongoing',
    status: 'active'
  },
  {
    id: 'ag-mtc',
    name: 'Supplier MTC & Cert Watchdog',
    responsibility: 'Keep all raw material heat-lot certs and ISO/AS9100 certs current',
    operations: 'Match incoming mill test certs to active POs and flag expirations < 30 days',
    cadence: 'Hourly',
    keyResult: '100% lot traceability prior to machining start',
    engagement: 'Escalate only if MTC missing > 24h before scheduled cut',
    term: 'Ongoing',
    status: 'active'
  }
];

export async function runRocketsAgent(agent, job) {
  if (agent.status !== 'active') {
    return {
      agentId: agent.id,
      skipped: true,
      escalate: false,
      message: `${agent.name} is paused.`
    };
  }

  const result = await runCrossModelVerification(job);
  const failedBalloons = result.characteristics
    .filter(c => !c.passed)
    .map(c => `${c.balloon} (dev ${c.deviation})`);

  if (failedBalloons.length > 0) {
    return {
      agentId: agent.id,
      escalate: true,
      severity: 'HIGH',
      timestamp: new Date().toISOString(),
      message: `HOLD on ${job.partNo}: ${failedBalloons.length} out-of-spec characteristic(s): ${failedBalloons.join(', ')}.`,
      verification: result
    };
  }

  return {
    agentId: agent.id,
    escalate: false,
    severity: 'NONE',
    timestamp: new Date().toISOString(),
    message: `${job.partNo} is 100% conforming (${result.passing}/${result.total}). Staying quiet per Engagement rule.`,
    verification: result
  };
}
