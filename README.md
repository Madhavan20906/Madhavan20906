<!-- Visuals are generated. Static: edit scripts/content.mjs, run `npm run build && npm run check`.
     Live panels: rebuilt every 6h by .github/workflows/live-lab.yml. -->

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/header-dark.svg">
  <img src="assets/build/header-light.svg" width="100%" alt="Madhavan P. I build AI systems you can verify. ML, MLOps, AI agents with human oversight. Chennai, India. Animated diagram: data flows through a model to a verify step; most results pass, and some are held for a human to approve.">
</picture>

**I build AI systems you can verify.** CSE undergrad at Chennai Institute of Technology. I build ML systems end to end (data, models, evaluation, deployment) and focus on the part most demos skip: **proving the output is right**, and keeping a human in control of consequential decisions.

**Previously:** intern at AGG Technologies (LLM API integration, speech pipelines, Android).<br>
**Open to:** ML / MLOps / applied-AI internships and new-grad roles.
<!-- TODO(madhavan): add availability window, e.g. "from May 2027". -->

[madhavan20906@gmail.com](mailto:madhavan20906@gmail.com) · [LinkedIn](https://www.linkedin.com/in/madhavan-p) · [All repositories](https://github.com/Madhavan20906?tab=repositories)
<!-- TODO(madhavan): add a Résumé link, and "Interactive lab ↗" once madhavan20906.github.io is rebuilt. -->

<p>
<a href="#selected-work"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/build/nav/nav-1-dark.svg"><img src="assets/build/nav/nav-1-light.svg" width="32%" alt="1: 30-second version, jump to selected work"></picture></a>
<a href="#deep-dives"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/build/nav/nav-2-dark.svg"><img src="assets/build/nav/nav-2-light.svg" width="32%" alt="2: engineer's deep dive, jump to deep dives"></picture></a>
<a href="#live-lab"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/build/nav/nav-3-dark.svg"><img src="assets/build/nav/nav-3-light.svg" width="32%" alt="3: live lab feed, jump to live lab"></picture></a>
</p>

## Live lab

<!-- LIVE:START (cache-busted by scripts/build-live.mjs; don't edit the ?v= values by hand) -->
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/live/feed-dark.svg?v=202612041241">
  <img src="assets/build/live/feed-light.svg?v=202612041241" width="100%" alt="Live lab feed, regenerated every 6 hours from the GitHub API: the repo I'm building now, this week's public commits and languages, and the latest repos shipped.">
</picture>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/live/terrain-dark.svg?v=202612041241">
  <img src="assets/build/live/terrain-light.svg?v=202612041241" width="100%" alt="Contribution terrain: the last 52 weeks of contributions drawn as a ridge line, with the busiest week pinned.">
</picture>
<!-- LIVE:END -->

<sub>Regenerated every 6 hours by a <a href=".github/workflows/live-lab.yml">GitHub Action</a> from the GitHub API, public repos only.</sub>

<!-- update monthly -->
**Now (Nov 2026)**
- Shipping **[Tandem](https://github.com/Madhavan20906/Tandem)** for #BuildHybridAI: measuring where Gemini Nano is good enough before routing to the cloud.
- Building the **[Verity](https://github.com/Madhavan20906/Verity)** benchmark: about 165 labelled citations with a held-out test split. Numbers get published once the test split has been run.

## Selected work

<a href="https://github.com/Madhavan20906/Tandem">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/cards/tandem-dark.svg">
  <img src="assets/build/cards/tandem-light.svg" width="100%" alt="Fig. 01, Tandem: measures which tasks an on-device model can really do, then routes by evidence. 285 tasks measured, 263-case leak corpus, 72 tests with CI, live demo. Animation: requests are routed to the device or, after a privacy guard, to the cloud; each answer adds a linked receipt.">
</picture>
</a>

**Tandem**: measured routing for hybrid on-device/cloud AI · <sub>TypeScript · Firebase AI Logic · Gemini Nano · Remote Config</sub> · [repo](https://github.com/Madhavan20906/Tandem) · [live demo](https://tandem-hybrid.web.app/)

<details><summary><b>Open the lab notes →</b></summary>
<br>

**Problem.** Hybrid-AI apps hardcode a guess ("short tasks on-device, long ones in the cloud"). Whether the local model is *good enough* for a task on a given device is never measured.<br>
**Approach.** Race Gemini Nano and the cloud model on the same tasks, score both with deterministic validators, and compile a routing policy where every rule carries a Wilson 95% lower bound. Ship the policy through Remote Config; a guard redacts Indian identifiers (Aadhaar, PAN, GSTIN…) before any cloud call; every answer gets a SHA-256-chained receipt.<br>
**What I measured.** 285 tasks on one laptop (i5-1334U, Iris Xe). Nano was accurate but slow: 0% of tasks fit an 8 s interactive budget, 86% fit a 30 s background budget, all passing validators. Translation into Tamil/Hindi passed only 33% on-device. The guard went from 108 leaks to 2 on a 263-case adversarial corpus.<br>
**Open gaps.** Single-device measurements; validators can't catch a fluent but unfaithful summary; the guard makes no zero-leak claim. ([Limitations](https://github.com/Madhavan20906/Tandem#limitations-stated-plainly))

</details>

<a href="https://github.com/Madhavan20906/Verity">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/cards/verity-dark.svg">
  <img src="assets/build/cards/verity-light.svg" width="100%" alt="Fig. 02, Verity: checks each citation exists, isn't retracted, and supports its claim. 42 unit tests with CI, evidence or abstain, NLI plus an LLM arbiter. Animation: six citations are checked; one is not found, one is partial, and a verified one is linked to its supporting passage.">
</picture>
</a>

**Verity**: citation verification with evidence · <sub>Python · FastAPI · Hugging Face · Gemini · Next.js</sub> · [repo](https://github.com/Madhavan20906/Verity)

<details><summary><b>Open the lab notes →</b></summary>
<br>

**Problem.** Fabricated, mis-cited and retracted references slip into essays and papers, and AI-text detectors answer the wrong question.<br>
**Approach.** Resolve each reference against Crossref, OpenAlex and Semantic Scholar; check retraction notices; retrieve the source text (open-access PDF or abstract); score claim/passage pairs with DeBERTa-v3 NLI; call Gemini only when NLI is unsure. Results stream to the browser over SSE.<br>
**What I measured.** 42 unit tests, no network, run in CI along with ruff, mypy and the frontend build. A ~165-item benchmark with dev/test splits is defined in [`benchmark/`](https://github.com/Madhavan20906/Verity/tree/HEAD/benchmark). Results aren't published yet, so I don't quote any.<br>
**Open gaps.** When Gemini arbitrates, its quote isn't yet string-matched against the retrieved passage (see [deep dive 1](#deep-dives)).

</details>

<a href="https://github.com/Madhavan20906/Grant-Guardian">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/cards/grant-guardian-dark.svg">
  <img src="assets/build/cards/grant-guardian-light.svg" width="100%" alt="Fig. 03, Grant Guardian: traces retractions through citation chains; ambiguous risk goes to a human. 90 tests passing, live on Render, AWS Bedrock and Strands. Animation: a retracted paper's contamination spreads through the citation graph and a review document is drawn for the principal investigator.">
</picture>
</a>

**Grant Guardian**: research-integrity agent · <sub>TypeScript · Python · AWS Bedrock · Strands SDK</sub> · [repo](https://github.com/Madhavan20906/Grant-Guardian) · [live demo](https://grant-guardian.onrender.com/) · [write-up](https://builder.aws.com/content/3JJch4QjsrB29idCCi4gvHP97S9/agents-for-humans-building-grant-guardian-a-safety-first-autonomous-research-integrity-agent-on-aws-bedrock-and-strands)

<details><summary><b>Open the lab notes →</b></summary>
<br>

**Problem.** Grant bibliographies keep citing papers that were retracted, or that rest on retracted work two hops away.<br>
**Approach.** Walk citation dependencies through Crossref and Semantic Scholar. A deterministic rule, [`classifyDecision`](https://github.com/Madhavan20906/Grant-Guardian/blob/HEAD/artifacts/api-server/src/lib/guardian-agent.ts#L8), decides who acts: a direct retraction is flagged automatically; a propagated risk is `escalated: true` to the investigator's decision inbox, never judged by the model.<br>
**What I measured.** 90 tests (66 TypeScript + 24 Python) in CI, covering adversarial inputs, propagation and provenance. A three-part write-up was published on AWS Builder Center.<br>
**Open gaps.** No precision/recall numbers yet on real grant bibliographies; the tests check invariants, not detection quality.

</details>

<a href="https://github.com/Madhavan20906/ProofPilot">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/cards/proofpilot-dark.svg">
  <img src="assets/build/cards/proofpilot-light.svg" width="100%" alt="Fig. 04, ProofPilot: agents investigate via WebMCP; consequential changes wait for a human. 13 WebMCP tools, 13 engine tests, live demo. Animation: agents feed evidence into a proposal that stops at a human gate, is approved, and only then executes.">
</picture>
</a>

**ProofPilot**: human-approved decision workspace · <sub>TypeScript · React · WebMCP</sub> · [repo](https://github.com/Madhavan20906/ProofPilot) · [live demo](https://proofpilot-kappa.vercel.app/)

<details><summary><b>Open the lab notes →</b></summary>
<br>

**Problem.** "Which vendor / tool / architecture?" decisions get collapsed into one confident AI answer with the reasoning hidden.<br>
**Approach.** Expose the decision's domain logic as 13 typed WebMCP tools on the page, in tiers. Discovery and analysis tools (read state, search evidence, sensitivity sweeps, contradiction checks) run freely. Governance tools ([`propose_weight_change`, `propose_decision`](https://github.com/Madhavan20906/ProofPilot/blob/HEAD/artifacts/proofpilot/src/lib/webmcp.ts#L656)) only create pending proposals; state changes happen in [`resolveActionStore`](https://github.com/Madhavan20906/ProofPilot/blob/HEAD/artifacts/proofpilot/src/lib/store.ts#L329) when a human approves.<br>
**What I measured.** 13 decision-engine tests; live call traces of every tool the agent invokes.<br>
**Open gaps.** Agents need a WebMCP-aware host (e.g. WebMCP-enabled Chrome), which is still early; there's no evaluation of agent decision quality yet.

</details>

<a href="https://github.com/Madhavan20906/SentinelMesh-Governance-Platform">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/cards/sentinelmesh-dark.svg">
  <img src="assets/build/cards/sentinelmesh-light.svg" width="100%" alt="Fig. 05, SentinelMesh: multi-agent runtime where authorization is plain code, never the model's call. Deterministic authorization, 10 policy and API tests, Google ADK on Cloud Run. Animation: agent requests pass a policy ring; a violating one is diverted to quarantine and each decision is logged.">
</picture>
</a>

**SentinelMesh**: policy-governed multi-agent runtime · <sub>Python · Google ADK · Gemini · Cloud Run</sub> · [repo](https://github.com/Madhavan20906/SentinelMesh-Governance-Platform)

<details><summary><b>Open the lab notes →</b></summary>
<br>

**Problem.** Agent systems fail by trusting malformed model output, letting the model reason about its own permissions, or cascading one failure.<br>
**Approach.** Screen inbound text for injection patterns before it reaches a model; decide access in [plain Python](https://github.com/Madhavan20906/SentinelMesh-Governance-Platform/blob/HEAD/gcp/sentinelmesh/policy.py#L33) with scoped sub-agents; wrap model calls in a bounded retry that degrades to a schema-valid default; keep an audit trail. A read-only "policy twin" explains denials without executing anything.<br>
**What I measured.** 10 tests, including "injection denies even when scope matches" and "semantic signal fails closed".<br>
**Open gaps.** Injection screening is regex plus a semantic signal; no red-team corpus numbers yet.

</details>

<a href="https://github.com/Madhavan20906/AIMLP-Adaptive-AI-Model-Lifecycle-Platform">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/cards/aimlp-dark.svg">
  <img src="assets/build/cards/aimlp-light.svg" width="100%" alt="Fig. 06, AIMLP: ranks models, checks the winner for drift, then retrains or replaces it. KS-test drift check, registry with rollback, MLflow tracking. Animation: a score line drifts below a threshold, a retrain loop runs, a new model swaps in and the score recovers.">
</picture>
</a>

**AIMLP**: model lifecycle / MLOps platform · <sub>Python · scikit-learn · XGBoost · MLflow · FastAPI</sub> · [repo](https://github.com/Madhavan20906/AIMLP-Adaptive-AI-Model-Lifecycle-Platform)

<details><summary><b>Open the lab notes →</b></summary>
<br>

**Problem.** Models are trained once and quietly decay as data shifts.<br>
**Approach.** Mode 1 profiles a CSV, shortlists algorithms from dataset traits and trains a ranked leaderboard (scikit-learn, XGBoost, LightGBM, CatBoost) tracked in MLflow. Mode 2 re-evaluates the active model on new data, checks drift, and retrains or replaces it (see [deep dive 3](#deep-dives)). Versions live in a registry with [rollback](https://github.com/Madhavan20906/AIMLP-Adaptive-AI-Model-Lifecycle-Platform/blob/HEAD/registry/model_registry.py#L233).<br>
**What I measured.** Nothing I'd quote yet: there's no test suite or benchmark run in the repo.<br>
**Open gaps.** Add tests; wire in the streaming DDM error-drift detector that's implemented but not yet called.

</details>

<details>
<summary><b>More projects</b></summary>
<br>

- [EthnoTrace](https://github.com/Madhavan20906/Ethnotrace): extracts traditional plant knowledge from documents, resolves botanical names, links claims to literature, with human review.
- [CarbonTrace](https://github.com/Madhavan20906/CarbonTrace): carbon-credit verification from satellite evidence, with on-chain land locking to stop double counting. IEEE ClimateChain 2026.
- [ShadowProof](https://github.com/Madhavan20906/ShadowProof): simulates a consequential action and shows downstream effects before anything changes.
- [Stock-Bot](https://github.com/Madhavan20906/Stock-Bot): LSTM price model, PPO agent, FinBERT sentiment and Markowitz allocation (PyTorch, stable-baselines3).
- [Enterprise AI Copilot](https://github.com/Madhavan20906/Enterprise-AI-Operating-System-Copilot-): LangGraph multi-agent chat with hybrid RAG (Qdrant + BM25) and a Neo4j knowledge graph.
- [DeskMate](https://github.com/Madhavan20906/Deskmate): WebXR productivity space for Meta Quest with a Gemini voice companion.
- [Android Voice Assistant](https://github.com/Madhavan20906/Android-Voice-Assistant): Kotlin voice assistant that runs a local LLM through llama.cpp, built around a foreground service.

</details>

## Deep dives

<details>
<summary><b>1 · Evidence or abstain: how Verity avoids hallucinated verdicts</b></summary>
<br>

The easiest way to make a citation checker look good is to let an LLM read the claim and say "supported". That is exactly the failure Verity exists to catch, so the model is the *last* resort, not the first.

```mermaid
flowchart LR
  R[Reference] --> X{Found in Crossref /<br/>OpenAlex / S2?}
  X -- no --> NA[NO_ACCESS]
  X -- yes --> E{Source text<br/>retrievable?}
  E -- no --> NA
  E -- yes --> N[NLI on top passages<br/>DeBERTa-v3]
  N --> T{max entail / contradict<br/>≥ 0.60?}
  T -- yes --> V[Verdict + passage]
  T -- no --> G[Gemini arbitrates<br/>over top 5 passages] --> V
```

- **No source, no verdict.** If the reference can't be resolved or no text can be retrieved, the answer is `NO_ACCESS`, never a guess ([`judge_support`](https://github.com/Madhavan20906/Verity/blob/HEAD/backend/app/pipeline/support.py#L85)).
- **A cheap, inspectable model decides first.** The NLI cross-encoder scores claim/passage pairs; above a [0.60 trust threshold](https://github.com/Madhavan20906/Verity/blob/HEAD/backend/app/pipeline/support.py#L18) its verdict stands and the LLM is never called.
- **The LLM only breaks ties,** and only over retrieved passages, never from memory.
- **What isn't solved yet:** when Gemini arbitrates, the quote it returns replaces the retrieved passage without a string match against it. The next change is to reject any quote that isn't a substring of the retrieved text, so a verdict can never cite words the source doesn't contain.

</details>

<details>
<summary><b>2 · Approval gates: three ways to keep a human on the consequential path</b></summary>
<br>

"Human in the loop" usually means a confirm dialog the agent can talk its way past. Across three projects I've tried to make the gate structural: the agent physically lacks a code path that applies a consequential change.

```mermaid
flowchart LR
  A[Agent] -->|read / analyse| S[(State)]
  A -->|propose_*| P[Pending proposal]
  P --> H{Human}
  H -- approve --> S
  H -- reject --> X[Discarded, logged]
```

| Project | Where the gate lives | What the model can't do |
|---|---|---|
| ProofPilot | Governance tools only create pending actions; [`resolveActionStore`](https://github.com/Madhavan20906/ProofPilot/blob/HEAD/artifacts/proofpilot/src/lib/store.ts#L329) applies them on approval | change weights or pick the winner |
| Grant Guardian | [`classifyDecision`](https://github.com/Madhavan20906/Grant-Guardian/blob/HEAD/artifacts/api-server/src/lib/guardian-agent.ts#L8): direct retraction → flag; propagation → `escalated: true` | judge a second-order citation as safe |
| SentinelMesh | [`evaluate_access_policy`](https://github.com/Madhavan20906/SentinelMesh-Governance-Platform/blob/HEAD/gcp/sentinelmesh/policy.py#L33) in plain Python; the semantic injection signal [fails closed](https://github.com/Madhavan20906/SentinelMesh-Governance-Platform/blob/HEAD/gcp/sentinelmesh/policy.py#L55) | grant itself access |

The pattern: let the agent *investigate* freely (reads are cheap and reversible), make every *write* that matters a proposal, and keep the rule that sorts the two deterministic and testable.

</details>

<details>
<summary><b>3 · Drift: when to retrain, when to replace</b></summary>
<br>

AIMLP's Mode 2 treats "the data changed" and "the model got worse" as different questions, and refuses to swap models for a marginal gain.

```mermaid
flowchart LR
  D[New data] --> K[KS test per feature<br/>p &lt; 0.01 and stat &gt; 0.1]
  K --> S[Drift severity<br/>≥15% features: Medium<br/>≥40%: High]
  D --> H[Health score of<br/>active model]
  S --> H
  H -- Excellent / Good --> R[Retrain same algorithm]
  H -- Average / Poor --> L[Run leaderboard]
  L -- beats current by > threshold --> N[Replace + register version]
  L -- otherwise --> R
```

- **Effect size, not just significance.** A feature counts as drifted only if the KS p-value is below 0.01 *and* the statistic exceeds 0.1, because with enough rows everything is "significant" ([`data_drift_severity`](https://github.com/Madhavan20906/AIMLP-Adaptive-AI-Model-Lifecycle-Platform/blob/HEAD/core/drift_detector.py#L49)).
- **Hysteresis on model switching.** A challenger replaces the incumbent only if it wins by more than `switch_threshold` (default 3.0 points), so the registry doesn't flap between near-equal models ([`evolve_model`](https://github.com/Madhavan20906/AIMLP-Adaptive-AI-Model-Lifecycle-Platform/blob/HEAD/core/decision_engine.py#L160)).
- **Every swap is reversible:** versions are registered and [rollback](https://github.com/Madhavan20906/AIMLP-Adaptive-AI-Model-Lifecycle-Platform/blob/HEAD/registry/model_registry.py#L233) is one call.
- **What isn't solved yet:** the streaming DDM error-rate detector is implemented but not wired into this flow, and there are no tests. Both are next.

</details>

## How I build

- **Measure, don't guess.** Routing and model choices come from measured runs with stated uncertainty. ([Tandem results](https://github.com/Madhavan20906/Tandem#what-we-found-when-we-measured))
- **Evidence or abstain.** No retrievable source, no verdict. ([Verity](#deep-dives))
- **Humans approve consequential actions.** The approval gate is architecture, not a dialog. ([deep dive 2](#deep-dives))
- **Ship it with tests, and say what's missing.** Tandem, Verity and Grant Guardian run their suites in GitHub Actions; every project above lists its open gaps.

## Toolbox

| | |
|---|---|
| **ML / AI** | Python · PyTorch · Hugging Face Transformers · scikit-learn · XGBoost |
| **LLMs & agents** | Gemini (incl. Nano) · AWS Bedrock + Strands · Google ADK · LangGraph · WebMCP |
| **MLOps / infra** | FastAPI · Docker · GitHub Actions · MLflow · Cloud Run · Render · Firebase |
| **Product** | TypeScript · React · Next.js · Tailwind |
| **Mobile** | Kotlin / Android · on-device LLMs (llama.cpp) |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/footer-dark.svg">
  <img src="assets/build/footer-light.svg" width="100%" alt="madhavan20906 · the living lab · live panels auto-update every 6 hours">
</picture>

<details>
<summary><kbd>?</kbd></summary>
<br>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/rules-dark.svg">
  <img src="assets/build/rules-light.svg" width="100%" alt="Lab rules: 1. Measure it. 2. Show the evidence. 3. A human signs off.">
</picture>
</details>
