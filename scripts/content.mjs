// Copy for the SVGs. Every proof point here was checked against its repo
// (test counts counted in code, demos returned HTTP 200) on 2026-11-29.
export const header = {
  name: 'Madhavan P',
  line: 'I build AI systems you can verify.',
  kicker: 'FIELD NOTES · CSE · CHENNAI INSTITUTE OF TECHNOLOGY',
  meta: 'ML · MLOPS · AI AGENTS WITH HUMAN OVERSIGHT · CHENNAI, IN',
  nodes: ['DATA', 'MODEL', 'VERIFY', 'HUMAN'],
};

export const footer = { left: 'MADHAVAN20906 · FIELD NOTES', right: 'UPDATED NOV 2026' };

// Glyph boxes are 200 x 120, drawn at (600, 46) on each card.
export const projects = [
  {
    slug: 'tandem',
    name: 'Tandem',
    kicker: 'MEASURED ROUTING',
    line: 'Measures which tasks an on-device model can really do, then routes each request by evidence.',
    proof: ['285 TASKS MEASURED', '263-CASE LEAK CORPUS', '72 TESTS · CI', 'LIVE DEMO'],
    glyph: {
      edges: 'M16 60H64M75 56L124 29M75 64L124 91M136 29L182 55M136 91L182 65',
      nodes: [[10, 60], [70, 60, 'a'], [130, 25], [130, 95], [190, 60, 'v']],
      labels: [['DEVICE', 130, 9], ['CLOUD', 130, 120]],
    },
  },
  {
    slug: 'verity',
    name: 'Verity',
    kicker: 'CITATION VERIFICATION',
    line: 'Checks that every citation exists, isn’t retracted, and actually supports the claim it’s cited for.',
    proof: ['42 UNIT TESTS · CI', 'VERBATIM-QUOTE EVIDENCE', 'NLI: DEBERTA-V3'],
    glyph: {
      edges: 'M16 58L74 23M16 60H74M16 62L74 97M86 20L144 57M86 60H144M86 100L144 63M156 60H181',
      nodes: [[10, 60], [80, 20], [80, 60], [80, 100], [150, 60, 's'], [190, 60, 'v']],
      labels: [['CLAIM', 10, 88], ['INDEXES', 80, 122], ['QUOTE', 150, 88]],
    },
  },
  {
    slug: 'grant-guardian',
    name: 'Grant Guardian',
    kicker: 'RESEARCH INTEGRITY',
    line: 'Traces retracted papers through citation chains; ambiguous risk goes to a human, not the model.',
    proof: ['90 TESTS PASSING', 'LIVE ON RENDER', 'AWS BEDROCK · STRANDS'],
    glyph: {
      edges: 'M26 56L84 28M26 64L84 92',
      edges2: 'M96 25L154 12M96 28L154 46M96 95L154 80M96 98L154 112',
      nodes: [[20, 60, 'x'], [90, 25], [90, 95], [160, 10], [160, 46], [160, 80], [160, 112, 's']],
      labels: [['RETRACTED', 20, 100], ['CASCADE', 160, 134]],
    },
  },
  {
    slug: 'proofpilot',
    name: 'ProofPilot',
    kicker: 'HUMAN-APPROVED DECISIONS',
    line: 'Agents investigate through WebMCP tools; any consequential change waits for a human to approve it.',
    proof: ['13 WEBMCP TOOLS', '13 ENGINE TESTS', 'LIVE DEMO'],
    glyph: {
      edges: 'M16 60H64M76 60H136M144 60H181',
      nodes: [[10, 60], [70, 60, 's'], [140, 60, 'g'], [190, 60, 'v']],
      labels: [['AGENT', 10, 92], ['PROPOSE', 70, 92], ['HUMAN', 140, 92], ['STATE', 196, 92]],
    },
  },
  {
    slug: 'sentinelmesh',
    name: 'SentinelMesh',
    kicker: 'AGENT GOVERNANCE',
    line: 'Multi-agent runtime where authorization is plain code and every agent stays inside its tool scope.',
    proof: ['DETERMINISTIC AUTHZ', '10 POLICY + API TESTS', 'GOOGLE ADK · CLOUD RUN'],
    glyph: {
      edges: 'M16 60H94M106 56L184 22M106 60H184M106 64L184 98',
      edges2: 'M170 4H210V116H170Z',
      nodes: [[10, 60], [52, 60, 'g'], [100, 60, 's'], [190, 20], [190, 60], [190, 100]],
      labels: [['AUTHZ', 52, 92], ['SCOPES', 190, 134]],
    },
  },
  {
    slug: 'aimlp',
    name: 'AIMLP',
    kicker: 'MODEL LIFECYCLE · MLOPS',
    line: 'Trains a model leaderboard, watches the winner for drift, then retrains it or replaces it.',
    proof: ['KS-TEST + DDM DRIFT', 'REGISTRY + ROLLBACK', 'MLFLOW TRACKING'],
    glyph: {
      edges: 'M46 24H154M160 30V94M154 100H46M40 94V30',
      nodes: [[40, 24], [160, 24, 's'], [160, 100], [40, 100, 'a']],
      labels: [['TRAIN', 40, 8], ['REGISTRY', 160, 8], ['MONITOR', 160, 124], ['DRIFT', 40, 124]],
    },
  },
];
