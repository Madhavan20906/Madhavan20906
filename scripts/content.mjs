// Copy for the static SVGs. Every proof point was checked against its repo on
// 2026-11-29: test counts counted in code, demos returned HTTP 200, and features
// confirmed wired up (not just present) before being claimed.
export const header = {
  name: 'Madhavan P',
  line: 'I build AI systems you can verify.',
  kicker: 'FIELD NOTES · CSE · CHENNAI INSTITUTE OF TECHNOLOGY',
  meta: 'ML · MLOPS · AI AGENTS WITH HUMAN OVERSIGHT · CHENNAI, IN',
};

export const footer = { left: 'MADHAVAN20906 · THE LIVING LAB', right: 'LIVE PANELS AUTO-UPDATE EVERY 6H' };

export const nav = [
  { slug: 'nav-1', key: '1', label: '30-SECOND VERSION', sub: 'JUMP TO SELECTED WORK' },
  { slug: 'nav-2', key: '2', label: 'ENGINEER’S DEEP DIVE', sub: 'JUMP TO DEEP DIVES' },
  { slug: 'nav-3', key: '3', label: 'LIVE LAB FEED', sub: 'JUMP TO LIVE LAB' },
];

export const rules = ['Measure it.', 'Show the evidence.', 'A human signs off.'];

export const projects = [
  { slug: 'tandem', name: 'Tandem', kicker: 'MEASURED ROUTING',
    line: 'Measures which tasks an on-device model can really do, then routes by evidence.',
    proof: ['285 TASKS MEASURED', '263-CASE LEAK CORPUS', '72 TESTS · CI', 'LIVE DEMO'] },
  { slug: 'verity', name: 'Verity', kicker: 'CITATION VERIFICATION',
    line: 'Checks each citation exists, isn’t retracted, and supports its claim.',
    proof: ['42 UNIT TESTS · CI', 'EVIDENCE OR ABSTAIN', 'NLI + LLM ARBITER'] },
  { slug: 'grant-guardian', name: 'Grant Guardian', kicker: 'RESEARCH INTEGRITY',
    line: 'Traces retractions through citation chains; ambiguous risk goes to a human.',
    proof: ['90 TESTS PASSING', 'LIVE ON RENDER', 'AWS BEDROCK · STRANDS'] },
  { slug: 'proofpilot', name: 'ProofPilot', kicker: 'HUMAN-APPROVED DECISIONS',
    line: 'Agents investigate via WebMCP; consequential changes wait for a human.',
    proof: ['13 WEBMCP TOOLS', '13 ENGINE TESTS', 'LIVE DEMO'] },
  { slug: 'sentinelmesh', name: 'SentinelMesh', kicker: 'AGENT GOVERNANCE',
    line: 'Multi-agent runtime where authorization is plain code, never the model’s call.',
    proof: ['DETERMINISTIC AUTHZ', '10 POLICY + API TESTS', 'ADK · CLOUD RUN'] },
  { slug: 'aimlp', name: 'AIMLP', kicker: 'MODEL LIFECYCLE · MLOPS',
    line: 'Ranks models, checks the winner for drift, then retrains or replaces it.',
    proof: ['KS-TEST DRIFT CHECK', 'REGISTRY + ROLLBACK', 'MLFLOW TRACKING'] },
];
