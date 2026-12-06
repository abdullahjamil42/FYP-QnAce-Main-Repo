"""
Q&Ace — interview question content.

Each entry is (question, rubric). The question is spoken aloud, so it is short and concrete:
a scenario with a constraint, not a textbook prompt. The rubric is never spoken. It lists what a
strong answer covers and is given to the interviewer model, so a follow-up can name the specific
thing the candidate skipped instead of asking something generic.
"""

from __future__ import annotations

ROLE_QUESTIONS: dict[str, list[tuple[str, str]]] = {
    "software_engineer": [
        (
            "Your service's p99 latency doubled after last Tuesday's release and nobody knows why. Walk me through how you would find the cause.",
            "Strong: starts by scoping (which endpoints, when exactly, correlated with the deploy or traffic); checks dashboards, traces and logs before guessing; compares the release diff; forms hypotheses and tests one at a time; considers rollback as a mitigation while investigating; names a concrete tool or metric. Weak: jumps straight to a fix, or says 'check the logs' with no method.",
        ),
        (
            "Design a rate limiter for a public API used by thousands of clients. What algorithm would you pick and why?",
            "Strong: clarifies per-user vs per-IP vs per-key and the limits; compares token bucket, sliding window and fixed window with their trade-offs; handles a distributed setup (shared store such as Redis, atomicity, clock skew); decides what happens on limit (429, Retry-After); mentions failure mode if the store is down. Weak: only describes one algorithm with no trade-offs or distribution.",
        ),
        (
            "Tell me about a technical decision you made that you later regretted. What did you learn from it?",
            "Strong: a specific decision of their own, the reasoning at the time, what went wrong with real consequences, how they detected it, what they changed afterwards in how they decide. Weak: blames others, picks a trivial mistake, or no lesson.",
        ),
        (
            "A read-heavy endpoint is hitting the database too hard. How would you add caching, and what could go wrong?",
            "Strong: picks where to cache (client, CDN, app, DB layer) and why; key design and TTL; invalidation strategy; stampede or thundering herd protection; stale-data tolerance tied to the use case; how to measure hit rate. Weak: says 'use Redis' without invalidation or consistency discussion.",
        ),
        (
            "Describe a code review disagreement where you thought the other person was wrong. How did it end?",
            "Strong: states the technical substance of the disagreement, how they listened and tested their own assumption, what evidence or compromise resolved it, what happened to the relationship afterwards. Weak: wins by authority, avoids the conflict, or no specifics.",
        ),
        (
            "You inherit a large module with no tests and have to change its behavior. How do you make that change safely?",
            "Strong: characterization tests first to pin current behavior; small incremental changes; seams to isolate dependencies; feature flag or staged rollout; code review and monitoring after release; judging how much refactoring is worth it. Weak: rewrite from scratch, or just 'be careful'.",
        ),
        (
            "How do you decide between shipping a feature quickly and paying down technical debt? Give me a real example.",
            "Strong: a framework or criteria (user impact, cost of delay, risk, how fast the debt compounds), a concrete case with the outcome, how they communicated the trade-off to non-engineers. Weak: abstract opinion with no example.",
        ),
        (
            "Walk me through a system you designed. What were the trade-offs you made, and what would you change today?",
            "Strong: states the requirements and scale first; names the main components and why; at least two explicit trade-offs (consistency, cost, complexity, latency); honest about what they would change and why. Weak: lists technologies without reasons.",
        ),
    ],
    "web_engineering": [
        (
            "A product page feels slow on mobile. How would you find out why and fix it?",
            "Strong: measures first (Lighthouse, Web Vitals, real-user data, network throttling); separates network, JS execution and rendering causes; concrete fixes (image sizing, code splitting, caching, reducing re-renders, server rendering); verifies with before/after numbers. Weak: lists random optimizations with no measurement.",
        ),
        (
            "When would you choose server-side rendering over client-side rendering in a Next.js app, and what do you give up?",
            "Strong: ties the choice to SEO, first paint, personalization and data freshness; mentions static generation and incremental revalidation as a middle option; server cost, caching complexity, hydration cost and interactivity trade-offs. Weak: says SSR is 'faster' with no cost.",
        ),
        (
            "How would you handle authentication in a single-page app that talks to your own API?",
            "Strong: compares httpOnly cookies and tokens in storage with XSS and CSRF implications; refresh and expiry handling; logout and revocation; where auth checks must live (server, not just the UI); mentions SameSite or CSRF tokens. Weak: stores a JWT in localStorage with no security reasoning.",
        ),
        (
            "A form submission fails halfway because the API is down. What should the user see, and how do you build that?",
            "Strong: clear error states, preserving input, retry with backoff or manual retry, optimistic UI vs confirmation, idempotency so a retry does not double-submit, accessibility of the error message. Weak: just 'show an error toast'.",
        ),
        (
            "Your React app re-renders far too often and typing feels laggy. How do you diagnose and fix it?",
            "Strong: React Profiler to find the cause; state placed too high, unstable props or context churn; memoization used with judgement; list virtualization; moving state down or splitting context; confirms the fix with a measurement. Weak: wraps everything in useMemo.",
        ),
        (
            "How do you structure a REST API so it can change without breaking existing clients?",
            "Strong: versioning approach and when to use it; additive changes and deprecation windows; consistent error format; pagination and filtering conventions; contract tests or schema validation; communicating changes to consumers. Weak: only says 'use /v1'.",
        ),
        (
            "How would you make a data-heavy dashboard accessible to someone using only a keyboard and a screen reader?",
            "Strong: semantic HTML and landmarks; focus order and visible focus; ARIA only where native elements fall short; text alternatives for charts and a data table fallback; color contrast and not relying on color alone; testing with a real screen reader. Weak: 'add alt text'.",
        ),
        (
            "Describe your testing approach for a feature that touches the UI, an API call and a database.",
            "Strong: a balanced mix (fast unit tests, integration tests around the API and DB, a few end-to-end flows); what to mock and what not to; test data management; handling flaky tests; what they deliberately do not test. Weak: 'we test everything' or only unit tests.",
        ),
    ],
    "cloud_computing": [
        (
            "Design a deployment of a web service that must survive the loss of an entire cloud region. What do you build and what does it cost you?",
            "Strong: defines RTO and RPO first; active-active vs active-passive trade-offs; data replication and its consistency cost; DNS or global load balancer failover; testing failover regularly; cost of duplicated capacity. Weak: 'deploy in two regions' with no data story.",
        ),
        (
            "Your cloud bill jumped 40 percent this month. How do you find out why and bring it down?",
            "Strong: cost explorer and tagging to attribute spend; looks for idle or oversized resources, data transfer, storage growth and runaway autoscaling; quick wins vs structural changes (reserved or spot capacity, rightsizing, lifecycle rules); alerts and budgets to prevent a repeat. Weak: 'turn things off' with no attribution.",
        ),
        (
            "How do you manage secrets and permissions for a service running in the cloud?",
            "Strong: no secrets in code or images; a secrets manager with rotation; short-lived credentials via roles rather than long-lived keys; least privilege and scoped policies; audit logging; what to do when a secret leaks. Weak: environment variables only.",
        ),
        (
            "When would you pick serverless functions over containers, and when would you regret it?",
            "Strong: event-driven or spiky workloads, scale to zero, ops burden vs cold starts, execution limits, cost at steady high load, vendor lock-in, local testing and debugging difficulty. Weak: treats one as always better.",
        ),
        (
            "Walk me through a deployment pipeline that can ship to production many times a day without breaking users.",
            "Strong: automated tests and checks gating each stage; build once, deploy the same artifact; blue-green or canary with automatic rollback on health metrics; database migration strategy; feature flags; observability after release. Weak: 'run tests then deploy'.",
        ),
        (
            "A service autoscales on CPU but still falls over during traffic spikes. What do you look at?",
            "Strong: scaling lag vs spike speed; scaling on a better signal (queue depth, requests, latency); downstream bottlenecks such as the database or connection limits; warm capacity and limits; load testing; backpressure and graceful degradation. Weak: just raise the max instance count.",
        ),
        (
            "How would you move a monolith that runs in a data center into the cloud without a big-bang cutover?",
            "Strong: assessment and dependency mapping; lift-and-shift first vs re-architecture and why; strangler pattern, moving one piece at a time; data migration and dual-running period; rollback plan; measuring success. Weak: 'rewrite it as microservices'.",
        ),
        (
            "What do you monitor in a distributed system, and how do you decide what should wake someone up at night?",
            "Strong: the golden signals (latency, traffic, errors, saturation); SLOs and error budgets; alerting on symptoms users feel rather than every cause; tracing across services; reducing alert fatigue; runbooks. Weak: lists tools without a philosophy of what to alert on.",
        ),
    ],
    "ai_engineering": [
        (
            "You have a model that works well offline. How do you take it to production safely?",
            "Strong: packaging and reproducibility; serving choice (batch, online, streaming) with latency targets; shadow or canary rollout; monitoring inputs, outputs and business metric; rollback path; versioning of model, data and code. Weak: 'wrap it in an API'.",
        ),
        (
            "The model's accuracy has quietly dropped three months after launch. How do you find out why?",
            "Strong: separates data drift, concept drift and pipeline bugs; compares recent input distributions with training; checks label delay and whether ground truth is available; slices by segment; decides between retraining, fixing features or a rule fallback; sets up drift monitoring. Weak: 'just retrain'.",
        ),
        (
            "Build me a retrieval-augmented question answering system over a company's internal documents. What are the main design decisions?",
            "Strong: chunking strategy and size; embedding model choice; hybrid search and reranking; grounding and citing sources; handling out-of-scope questions and hallucinations; permissions per user; evaluation set and metrics for retrieval and answer quality. Weak: 'put docs in a vector database'.",
        ),
        (
            "Accuracy is 95 percent but the product team is unhappy. What could be going on, and what would you measure instead?",
            "Strong: class imbalance, cost of false positives vs false negatives, precision and recall, calibration, performance on key segments, the business metric, and error analysis on real failures. Weak: only repeats accuracy.",
        ),
        (
            "How do you decide between a large hosted model and a small fine-tuned one for a feature?",
            "Strong: quality on their own evaluation set; latency; cost per request at expected volume; data privacy; maintenance burden of fine-tuning; the option of prompting plus retrieval first; a plan to measure rather than guess. Weak: picks by hype.",
        ),
        (
            "Describe how you would design a training data pipeline that stays reproducible as the data grows.",
            "Strong: dataset versioning and lineage; deterministic splits that avoid leakage; validation checks on schema and distribution; orchestration and incremental processing; storing features consistently between training and serving. Weak: 'scripts in a notebook'.",
        ),
        (
            "How do you evaluate a generative feature when there is no single right answer?",
            "Strong: a curated test set from real usage; rubric-based human review; LLM-as-judge with known limits and spot checks; regression tracking across prompt or model changes; online signals; safety and failure cases. Weak: 'try it and see if it looks good'.",
        ),
        (
            "Tell me about a time a model or data problem hurt a real outcome. What did you change afterwards?",
            "Strong: a specific incident with measurable impact; how it was detected; their own part in the fix; a lasting process change such as tests, monitoring or review. Weak: vague, or a failure with no learning.",
        ),
    ],
    "data_scientist": [
        (
            "You are handed a new dataset and a vague question from the business. How do you get from there to something useful?",
            "Strong: clarifies the decision the analysis supports and the success metric first; checks data quality, missing values, definitions and leakage; exploratory analysis with hypotheses; simple baseline before complex models; communicates assumptions and uncertainty. Weak: starts modeling immediately.",
        ),
        (
            "Our A/B test shows a 3 percent lift but the p-value is 0.07. What do you tell the product manager?",
            "Strong: explains what the p-value does and does not say; looks at confidence interval, effect size and practical significance; sample size and power; whether peeking or multiple comparisons are an issue; recommends extending the test or deciding with explicit risk. Weak: 'it is not significant, so no effect'.",
        ),
        (
            "A fraud model has only 0.5 percent positive examples. How do you handle that?",
            "Strong: avoids accuracy as the metric; precision, recall and PR curve; resampling or class weights with their risks; threshold chosen from the cost of errors; proper validation that respects time; monitoring after launch. Weak: 'just oversample'.",
        ),
        (
            "Explain the difference between correlation and causation using an example from your own work.",
            "Strong: a real example with a confounder; how they tested or could test causality (experiment, natural experiment, controlled comparison); honest about what the data could not show. Weak: a textbook ice-cream example only.",
        ),
        (
            "How would you build a first version of a recommendation system with little data?",
            "Strong: starts with popularity or content-based baselines; cold start for users and items; implicit vs explicit feedback; offline metrics vs online testing; avoiding feedback loops; iterate toward collaborative filtering. Weak: jumps to deep learning.",
        ),
        (
            "Your model performs well in validation but badly after launch. What are the likely causes?",
            "Strong: leakage, train and serving skew, distribution shift, time-based split mistakes, selection bias, feedback loops; how they would verify each; fixes. Weak: 'overfitting' only.",
        ),
        (
            "How do you explain a model's prediction to a stakeholder who does not trust it?",
            "Strong: starts from their concern; uses feature importance or local explanations with caveats; concrete examples and counterexamples; shows validation on cases they know; is honest about limits instead of overselling. Weak: shows technical charts the audience cannot read.",
        ),
        (
            "Tell me about an analysis you did that changed a decision. How did you know you were right?",
            "Strong: a real decision and its stakes; how they checked the result (sensitivity, holdout, follow-up measurement); how they handled pushback; what actually changed. Weak: no decision, or no verification.",
        ),
    ],
}

BEHAVIORAL: list[tuple[str, str]] = [
    (
        "Tell me about a time you disagreed with a teammate on something that mattered. What did you do?",
        "STAR: a specific situation and what was at stake; their own actions in handling it, including listening to the other side; the outcome and what they would do differently. Weak: blames the other person, or avoids naming a real conflict.",
    ),
    (
        "Describe a project where you took the lead without being asked. What happened?",
        "STAR: why they stepped up; concrete actions they personally took (not 'we'); how they brought others along; a measurable result. Weak: vague team story with no personal contribution.",
    ),
    (
        "Tell me about a time you failed. What did you learn, and what do you do differently now?",
        "STAR: a real failure with real consequences; ownership without excuses; a specific change in behavior since. Weak: a disguised strength such as 'I work too hard'.",
    ),
    (
        "When everything is urgent, how do you decide what to work on? Give me a recent example.",
        "STAR: a concrete situation; the criteria used (impact, deadlines, dependencies); how they communicated trade-offs to stakeholders; the outcome. Weak: generic 'I make a list'.",
    ),
    (
        "Tell me about a time you had to learn something difficult quickly. How did you approach it?",
        "STAR: the stakes and the deadline; the learning method (docs, experiments, asking experts); how they applied it and checked their understanding; the result. Weak: no method.",
    ),
    (
        "Describe a time you received tough feedback. How did you react, and what changed?",
        "STAR: specific feedback; their honest first reaction; concrete steps they took; evidence that it improved. Weak: defensive tone or no change.",
    ),
    (
        "Tell me about a time you worked with someone very different from you. What made it work?",
        "STAR: the difference in style, background or priorities; what they adapted; how they built trust; the outcome. Weak: no real adaptation by them.",
    ),
    (
        "Give me an example of a decision you made with incomplete information.",
        "STAR: what was unknown and why they could not wait; how they reduced risk (assumptions, small test, reversible choice); the decision and the result. Weak: reckless or avoids deciding.",
    ),
]

CLOSING: list[tuple[str, str]] = [
    (
        "What are your salary expectations for this role?",
        "Strong: a researched range tied to the role and market, openness to total compensation, no apology. Weak: no number, or an unexplained extreme.",
    ),
    (
        "What questions do you have for us about the role or the team?",
        "Strong: specific, thoughtful questions about the work, success measures, team practices or challenges. Weak: no questions, or only about perks.",
    ),
    (
        "If you were offered this role, when could you start?",
        "Strong: a clear timeline with notice period and any constraints. Weak: evasive.",
    ),
]
