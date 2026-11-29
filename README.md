<!-- Visuals are generated: edit scripts/content.mjs or scripts/tokens.json, then `npm run build && npm run check`. -->

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/header-dark.svg">
  <img src="assets/build/header-light.svg" width="100%" alt="Madhavan P. I build AI systems you can verify. ML, MLOps, AI agents with human oversight. Chennai, India.">
</picture>

**I build AI systems you can verify.** CSE undergrad at Chennai Institute of Technology. I build ML systems end to end: data, models, evaluation, deployment. I care most about the part most demos skip: **proving the output is right**, and keeping a human in control of consequential decisions.

**Previously:** intern at AGG Technologies (LLM API integration, speech pipelines, Android).<br>
**Looking for:** ML / MLOps / applied-AI internships and new-grad roles.
<!-- TODO(madhavan): add availability window, e.g. "from May 2027". -->

[madhavan20906@gmail.com](mailto:madhavan20906@gmail.com) · [LinkedIn](https://www.linkedin.com/in/madhavan-p) · [All repositories](https://github.com/Madhavan20906?tab=repositories)
<!-- TODO(madhavan): add a Résumé link (PDF in this repo or a hosted URL). -->

<!-- update monthly -->
**Now (Nov 2026)**
- Shipping **[Tandem](https://github.com/Madhavan20906/Tandem)** for #BuildHybridAI: measuring where Gemini Nano is good enough before routing to the cloud.
- Building the **[Verity](https://github.com/Madhavan20906/Verity)** benchmark: about 165 labelled citations with a held-out test split. Numbers get published once the test split has been run.

## Selected work

<a href="https://github.com/Madhavan20906/Tandem">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/cards/tandem-dark.svg">
  <img src="assets/build/cards/tandem-light.svg" width="100%" alt="Fig. 01, Tandem: measures which tasks an on-device model can really do, then routes each request by evidence. 285 tasks measured, 263-case leak corpus, 72 tests with CI, live demo.">
</picture>
</a>

**Tandem**: on 285 measured tasks, Gemini Nano was accurate but too slow for an 8-second budget, and handled 86% of tasks at 30 seconds. Routing rules carry Wilson 95% lower bounds. A guard cut identifier leaks from 108 to 2 on a 263-case adversarial corpus.
<sub>TypeScript · Firebase AI Logic · Gemini Nano · Remote Config</sub> · [repo](https://github.com/Madhavan20906/Tandem) · [live demo](https://tandem-hybrid.web.app/)

<a href="https://github.com/Madhavan20906/Verity">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/cards/verity-dark.svg">
  <img src="assets/build/cards/verity-light.svg" width="100%" alt="Fig. 02, Verity: checks that every citation exists, isn't retracted, and supports the claim it's cited for. 42 unit tests with CI, verbatim-quote evidence, NLI with DeBERTa-v3.">
</picture>
</a>

**Verity**: resolves each reference against Crossref, OpenAlex and Semantic Scholar, checks retractions, then judges support with NLI and an LLM. Every support verdict carries a verbatim quote, or it abstains.
<sub>Python · FastAPI · Hugging Face · Gemini · Next.js</sub> · [repo](https://github.com/Madhavan20906/Verity)

<a href="https://github.com/Madhavan20906/Grant-Guardian">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/cards/grant-guardian-dark.svg">
  <img src="assets/build/cards/grant-guardian-light.svg" width="100%" alt="Fig. 03, Grant Guardian: traces retracted papers through citation chains; ambiguous risk goes to a human. 90 tests passing, live on Render, AWS Bedrock and Strands.">
</picture>
</a>

**Grant Guardian**: follows retractions through multi-hop citation chains in grant bibliographies. Direct retractions are flagged automatically; anything ambiguous goes to the investigator's decision inbox. 90 tests (66 TypeScript + 24 Python) run in CI.
<sub>TypeScript · Python · AWS Bedrock · Strands SDK</sub> · [repo](https://github.com/Madhavan20906/Grant-Guardian) · [live demo](https://grant-guardian.onrender.com/) · [write-up](https://builder.aws.com/content/3JJch4QjsrB29idCCi4gvHP97S9/agents-for-humans-building-grant-guardian-a-safety-first-autonomous-research-integrity-agent-on-aws-bedrock-and-strands)

<a href="https://github.com/Madhavan20906/ProofPilot">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/cards/proofpilot-dark.svg">
  <img src="assets/build/cards/proofpilot-light.svg" width="100%" alt="Fig. 04, ProofPilot: agents investigate through WebMCP tools; any consequential change waits for human approval. 13 WebMCP tools, 13 engine tests, live demo.">
</picture>
</a>

**ProofPilot**: a decision workspace where agents read evidence and run sensitivity sweeps freely, but weight changes and final picks are only proposals until a human approves them.
<sub>TypeScript · React · WebMCP</sub> · [repo](https://github.com/Madhavan20906/ProofPilot) · [live demo](https://proofpilot-kappa.vercel.app/)

<a href="https://github.com/Madhavan20906/SentinelMesh-Governance-Platform">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/cards/sentinelmesh-dark.svg">
  <img src="assets/build/cards/sentinelmesh-light.svg" width="100%" alt="Fig. 05, SentinelMesh: multi-agent runtime where authorization is plain code and every agent stays inside its tool scope. Deterministic authorization, 10 policy and API tests, Google ADK on Cloud Run.">
</picture>
</a>

**SentinelMesh**: injection screening runs before the model; permission checks are plain Python that fail closed; model calls are retried with a bound and fall back to a schema-valid default.
<sub>Python · Google ADK · Gemini · Cloud Run</sub> · [repo](https://github.com/Madhavan20906/SentinelMesh-Governance-Platform)

<a href="https://github.com/Madhavan20906/AIMLP-Adaptive-AI-Model-Lifecycle-Platform">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/build/cards/aimlp-dark.svg">
  <img src="assets/build/cards/aimlp-light.svg" width="100%" alt="Fig. 06, AIMLP: trains a model leaderboard, watches the winner for drift, then retrains or replaces it. KS-test and DDM drift detection, versioned registry with rollback, MLflow tracking.">
</picture>
</a>

**AIMLP**: trains and ranks a leaderboard of scikit-learn and gradient-boosting models, then monitors the deployed model with KS tests (data drift) and DDM (error drift) to decide between retraining and replacing it.
<sub>Python · scikit-learn · XGBoost · MLflow · FastAPI</sub> · [repo](https://github.com/Madhavan20906/AIMLP-Adaptive-AI-Model-Lifecycle-Platform)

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

## How I build

- **Measure, don't guess.** Routing and model choices come from measured runs with stated uncertainty, not heuristics. ([Tandem results](https://github.com/Madhavan20906/Tandem#what-we-found-when-we-measured))
- **Evidence or abstain.** A verdict without a source quote is not a verdict. ([Verity](https://github.com/Madhavan20906/Verity#responsible-ai))
- **Humans approve consequential actions.** The approval gate is part of the architecture, not a UI afterthought. ([ProofPilot](https://github.com/Madhavan20906/ProofPilot), [Grant Guardian](https://github.com/Madhavan20906/Grant-Guardian))
- **Ship it with tests.** Tandem, Verity and Grant Guardian run their suites in GitHub Actions; three of the six have live demos.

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
  <img src="assets/build/footer-light.svg" width="100%" alt="madhavan20906 · field notes · updated Nov 2026">
</picture>
