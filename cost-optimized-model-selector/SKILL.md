---
name: cost-optimized-model-selector
description: >-
  Use this skill when the user describes an AI-powered product or feature they are
  building and wants recommendations for the right AI models and APIs across
  development stages (prototyping, dogfooding, beta, and main release). Maps product
  workloads to live benchmarks on LiveBench and Artificial Analysis, optimizing for
  cost-efficiency without sacrificing necessary performance.
---

# Cost-Optimized AI Model Selector

Recommend the right AI models and APIs for a user's product by decomposing their product into distinct AI workloads, mapping those workloads to live industry benchmarks (**LiveBench** and **Artificial Analysis**), and designing a cost-efficient, stage-by-stage model routing strategy.

---

## Step 1: Gather Product & Constraint Inputs

Before recommending models, ensure you have (or ask concisely for) the following:
1. **Product & Core User Flow:** What the product does and what AI outputs the user sees.
2. **Distinct AI Workloads:** Break the product into separate jobs (e.g., high-volume extraction/JSON parsing, embeddings/retrieval, multi-document synthesis, coding/agents, multimodal vision/audio).
3. **Technical Constraints:** Context window size needed, latency sensitivity (real-time streaming vs. background job), and multimodal inputs.
4. **Budget, Region & Licensing:** Indie/bootstrapped vs. funded, regional payment constraints (e.g., pre-paid credits vs. recurring card billing), and whether open-weight/self-hostable/BYOK (Bring Your Own Key) support is required.

---

## Step 2: Map Workloads to Benchmarks (Live Lookup)

Never rely on stale model rankings from memory. Run `search_web` queries against `site:livebench.ai` and `site:artificialanalysis.ai` (and optionally `arena.ai`) to check current standings, pricing, and speed.

Select **only** the benchmark categories that match the product's actual workloads:

* **From LiveBench (`livebench.ai`):**
  * **Research:** Gathering, structuring, and synthesizing scattered sources into briefs/cards.
  * **Reasoning:** Multi-step logical deduction, comparison, and gap analysis.
  * **Coding / Agentic / Browser Use:** Repo-level code generation, multi-step tool use, or web navigation.
  * **Data Analysis / Design:** Structured data parsing or layout/presentation generation.
* **From Artificial Analysis (`artificialanalysis.ai`):**
  * **Knowledge Work (e.g., `AA-Briefcase`):** Long-horizon synthesis into structured deliverables.
  * **General Knowledge (e.g., `AA-Omniscience`):** Factual reliability and low hallucination across broad topics.
  * **Operational Metrics (Critical for cost-efficiency):**
    * **Cost per Task (USD)** & **$/1M input/output tokens** (including cached input rates)
    * **Time to First Token (TTFT)** & **Output Speed (tokens/sec)**
    * **Context Window** & **Open-Weight / License status**

---

## Step 3: Design a Tiered, Cost-Optimized Routing Strategy

Never route 100% of traffic to an expensive flagship model. Split workloads into tiers:

1. **On-Device / Zero-Cost Pre-Processing (₹0 / $0):**
   * Where applicable (e.g., Chrome extensions, desktop apps), offload raw text cleaning, filtering, or quick TL;DRs to local models (**Chrome Built-in AI / Gemini Nano** or **Ollama**) before calling cloud APIs.
2. **Tier 1 — High-Volume / Background (~80–90% of calls):**
   * Classification, structured JSON extraction, tagging, and simple summaries.
   * Pick the **lowest Cost-per-Task** models on Artificial Analysis that reliably follow schemas (e.g., ultra-budget Flash/Mini models or open-weight MoE models).
3. **Tier 2 — Balanced / Core User-Facing (~10–15% of calls):**
   * Nuanced synthesis, multi-document comparison, or long-context reasoning.
   * Pick mid-tier models with strong **LiveBench Research/Reasoning** + fast **TTFT** + large context windows.
4. **Tier 3 — Frontier / Premium (~1–5% of calls, Paid Tiers Only):**
   * Heavy multi-user/org reports, complex agentic loops, or high-stakes deliverables.
   * Gate behind **paid subscriptions or user credits** so unit economics stay positive.

---

## Step 4: Recommend Across the 4 Product Stages

Present concrete model and API recommendations across all four stages:

1. **Prototyping ($0 / ₹0):**
   * Free developer tiers (e.g., Google AI Studio free tier, Groq free tier, OpenRouter `:free` models, local Ollama/Chrome AI).
2. **Dogfooding (Minimal / One-Time Credit):**
   * Keep bulk traffic on free tiers; add a small one-time credit (e.g., $10 on OpenRouter) to A/B test Tier 1 vs. Tier 2/3 models on real prompts.
   * Explicitly flag **data-privacy boundaries** (free tiers may train on data—migrate before external users).
3. **Beta (Predictable Low Burn):**
   * Switch to **paid zero-data-retention APIs** using Tier 1 + Tier 2 routing.
   * Recommend product-specific cost savers: **context pruning** (send only high-signal snippets/highlights), **URL/content-hash deduplication**, **incremental state/graphs**, **per-user rate limits**, and **hard billing caps**.
4. **Main Release (Production Scale):**
   * Full **3-tier model router** (e.g., via OpenRouter or LiteLLM) + semantic caching.
   * If the product is **open-source**, include **BYOK (Bring Your Own Key)** and **self-hostable open-weight** options (Apache 2.0 / MIT) alongside a managed cloud tier.

---

## Step 5: Verify & Deliver

Before finalizing the response:
* Confirm all cited model names, prices, context windows, and benchmark standings came from live search results in the current session.
* Present a clear table mapping **Workload → Benchmark → Recommended Model(s) → Estimated Cost Role**.
* Highlight the top 2–3 architectural cost-savers specific to the user's product.
