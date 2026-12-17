# QueinB: GenAI API Roadmap & Open-Source Business Model

> **Project:** QueinB — Collaborative goal-oriented Chrome extension & project workspace that captures browsing context—including **user activity on the webpage (cursor/section-level attention, dwell time, and text highlights)**—turns bookmarks into insight-rich Knowledge Cards, tracks user understanding, and helps teammates catch up to each other's research journeys.  
> **Context:** Open-source project built by an indie developer in India optimizing for **₹0–minimal burn** early on, strict data privacy by Beta, and positive unit economics at scale.

---

## 1. Mapping Benchmarks to QueinB's Core AI Workloads

QueinB has **three distinct AI workloads**, each with different intelligence, latency, and cost requirements:

| Workload | What QueinB Does | Relevant Benchmarks ([LiveBench 2.0](https://livebench.ai/) & [Artificial Analysis v5.0.2](https://artificialanalysis.ai/)) | Key Operational Metric |
| :--- | :--- | :--- | :--- |
| **1. Knowledge Card Extraction** | Strips noise from bookmarked pages/DOM, incorporates **user highlights & high-attention sections (cursor/dwell signals)**, and outputs structured JSON (key claims, personalized takeaways, concepts). | **AA-Omniscience** (factual reliability), **LiveBench Research** | **Cost per Task (USD)** & **Time to First Token (TTFT)** |
| **2. Context & Understanding Graph** | Embeds concepts and weights them by **attention & highlight signals** (what the user deeply read vs. skimmed) to map what User A knows vs. what User B knows. | Embedding retrieval quality & Matryoshka dimension efficiency | **Storage & $/1M tokens** |
| **3. Understanding Diff & Catch-Up Synthesis** | Compares two users' knowledge states and generates a tailored Catch-Up Brief / reading path. | **LiveBench Research & Reasoning**, **AA-Briefcase (Knowledge Work)** | **Context Window** & **Reasoning Accuracy** |

*(Benchmarks like `SWE-bench`, `Terminal-Bench`, and `FrontierCode-AA` are lower priority unless QueinB specifically targets software engineering workflows.)*

---

## 2. Stage-by-Stage GenAI API Recommendations

### Stage 1: Prototyping (Cost: ₹0)
*Goal: Validate the core loop (Bookmark → Knowledge Card → Understanding Diff) without spending money.*

* **Pre-processing (On-Device, ₹0):** **Chrome Built-in AI (`ai.summarizer` / `ai.languageModel`, powered by Gemini Nano)**
  * Runs locally inside Chrome to filter raw webpage text using **section-level attention (cursor/scroll dwell) and user highlights**, sending only relevant context to the cloud API.
* **Knowledge Cards + Catch-Up Synthesis:** **Google AI Studio Free Tier (`Gemini Flash`)**
  * $0 cost, no credit card required, **1M+ token context window** (fits 20–30 pages/cards in one diff prompt), and reliable JSON output.
* **Context Graph Embeddings:** **Google AI Studio Free Tier (`gemini-embedding-001`)**
  * $0 cost; supports Matryoshka dimensions (e.g., **768 dims** to keep Supabase `pgvector` storage small).
* **Prompt Experimentation:** **OpenRouter (`:free` models)**
  * Single OpenAI-compatible SDK to test open-weight models (~50 req/day free).

---

### Stage 2: Dogfooding (Cost: ₹0 – ₹850 one-time)
*Goal: Use QueinB daily on real research with 3–10 trusted peers; benchmark prompt quality.*

* **Keep Extraction & Embeddings on Google AI Studio Free Tier** (personal usage stays well within RPM/TPM limits).
* **Add $10 (~₹850) One-Time Credit on OpenRouter:**
  * Bumps `:free` model limits up to **1,000 req/day**.
  * Lets you A/B test your hardest "Understanding Diff" prompts across `Gemini Flash`, `GPT-6.1/6.2 Sol`, and `Claude Sonnet 5.5` to see where a mid-tier model is genuinely worth paying for.
* **Privacy Boundary:** Free tiers (such as Google AI Studio Free) may use prompts for model improvement. Keep dogfooding limited to non-sensitive research, and **switch to paid tiers before inviting external Beta users**.

---

### Stage 3: Closed / Public Beta (Cost: ~₹500 – ₹3,000/month)
*Goal: Onboard 50–500 external users with zero-data-retention privacy and strict cost guardrails.*

* **Knowledge Card Extraction (~85% of volume):**
  * **Inkling 2 Mini** (~$0.07–$0.10 in / $0.30–$0.40 out per 1M tokens, 1M context, multimodal, Apache 2.0), **Muse Ember 1.1** (~$0.07 in / $0.35 out), **Qwen 3.5 Flash / 35B-A3B** (~$0.065–$0.16 in, great for multilingual pages), or **DeepSeek V4.1 Flash** (~$0.14–$0.22 in).
  * Continue using **Chrome `ai.summarizer`** locally as a free pre-filter when supported by the user's device.
* **Context Graph Embeddings:** **Paid `gemini-embedding-001`** (~$0.15 / 1M tokens).
* **Understanding Diff & Catch-Up Briefs (~15% of volume):** **Qwen 3.5 Plus** (~$0.26–$0.30 in / $1.56–$1.80 out, 1M context, toggleable Thinking mode), **Inkling 2 Small** (~$0.30 in / $1.00 out, 262k context), **Gemini 4 Hydrogen**, or **GPT-6.1/6.2 Sol**.
* **Mandatory Beta Cost Guardrails:**
  1. **Attention-Weighted Context Pruning:** Instead of sending an entire long webpage to the cloud LLM, pass **highlighted snippets + high-attention sections** in full and only headings/TL;DRs for skimmed sections—cutting token costs by 60–80% while making Knowledge Cards more accurate.
  2. **Two-Layer URL + Content-Hash Deduplication:** Extract and embed the **base page structure** once per URL hash across all users, while storing **user-specific attention weights, highlights, and personalized card summaries** as lightweight overlays.
  3. **Incremental Concept Maps:** Store a compact JSON concept graph per user/project (weighted by attention/highlights); pass only the *delta* rather than re-sending entire browsing histories on every diff.
  4. **Per-User Rate Limits & Hard Spend Caps:** Enforce daily quotas via Redis (e.g., Upstash free tier) and set hard billing caps in your API dashboards.

---

### Stage 4: Main Release (Production Scale)
*Goal: Fast Chrome side-panel UX, enterprise privacy, and positive unit economics.*

Use a **3-Tier Model Router** (via **OpenRouter** or **LiteLLM**):

| Traffic Tier | QueinB Feature | Model Choice | Justification |
| :--- | :--- | :--- | :--- |
| **On-Device (₹0)** | Raw DOM cleaning, **attention/highlight filtering**, quick TL;DR | **Chrome Built-in AI (Gemini Nano)** | Zero server cost, instant latency, keeps raw cursor/browsing telemetry private on-device. |
| **Tier 1: High-Volume (~85%)** | Knowledge Card JSON extraction, tagging, tool-calling | **Inkling 2 Mini** / **Qwen 3.5 Flash (35B-A3B)** / **Muse Ember 1.1** / **DeepSeek V4.1 Flash** | Ultra-low Cost per Task; `Inkling 2 Mini` brings 1M multimodal context + Apache 2.0; `Qwen` excels on multilingual pages. |
| **Tier 2: Balanced (~12%)** | User-to-User Understanding Diffs (Free/Pro) | **Qwen 3.5 Plus** (Thinking mode) / **Inkling 2 Small** / **Gemini 4 Hydrogen** / **GPT-6.2 Sol** | `Qwen 3.5 Plus` gives 1M context at ~$0.26–$0.30/1M in; `Hydrogen` & `Sol` lead *LiveBench Research/Reasoning* + fast TTFT. |
| **Tier 3: Premium (~3%, Paid Only)** | Deep Team Catch-Up Reports & Project Specs | **Claude Sonnet 5.5** / **Qwen 3.8-Max / Qwen 4-Max** *(or **Claude Fable 5.2 / Opus 5.5** / **GPT-6.3 Astra**)* | Top *AA-Briefcase (Knowledge Work)* & frontier synthesis—strictly funded by paid team plans. |

> **India Billing Tip:** Pre-pay credits (OpenRouter) or use a zero-forex card with Google Cloud Billing to avoid **RBI e-mandate auto-renewal failures** on recurring international card charges.

---

## 3. Open-Source Business Model & Pricing Tiers

Because QueinB is **open source**, users can inspect the code and self-host. The most proven monetization strategy for open-source developer/productivity tools is **Open-Core + Managed Cloud SaaS + BYOK (Bring Your Own Key)**:

* **Open-Source Core (MIT / Apache-2.0):** Chrome extension, local Knowledge Card extraction, and basic self-hostable backend.
* **Commercial / Managed Cloud Value:** Zero-setup cloud sync, hosted team workspaces, shared Understanding Graphs, higher-tier AI models without managing API keys, and enterprise compliance.

### Recommended Pricing Tiers (with India PPP Option)

| Tier | Target User | Global Price *(India PPP)* | AI & Feature Limits | How It Stays Profitable |
| :--- | :--- | :--- | :--- | :--- |
| **1. Self-Hosted / BYOK (Open Source)** | Privacy-first devs & hobbyists | **Free Forever (₹0)** | Full extension + self-hosted backend; runs on **Chrome Nano**, **User's Own API Key (BYOK)**, or local **Inkling 2 Mini / Qwen 3.5-9B / Qwen 4 35B-A3B** (Ollama/vLLM). | **₹0 AI cost to you.** Apache 2.0 open-weights give users zero vendor lock-in and drive GitHub adoption. |
| **2. Cloud Free** | Individual explorers trying QueinB | **₹0 / month** | Hosted sync, 1 project, up to **50 Knowledge Cards/mo**, basic Catch-Up Diffs (**Tier 1 models**). | Ultra-cheap extraction (~₹1–₹3/user/mo) + URL-hash deduplication acts as a low-cost acquisition funnel. |
| **3. Pro Researcher** | Solo power users & heavy learners | **$9/mo** *(₹299–₹399/mo India)* | Unlimited Knowledge Cards, full personal Understanding Graph, **Tier 2 models (`Qwen 3.5 Plus` / `Gemini 4 Hydrogen` / `GPT-6.2 Sol`)**, or cloud sync with BYOK. | High gross margin (>80%) even for heavy readers due to caching + Tier 1/2 routing. |
| **4. Team / Organization** *(Primary Revenue)* | Startups, research labs, study cohorts | **$15/user/mo** *(₹699–₹999/user/mo India)* | Shared project lifecycles, **Team Understanding Diffs**, **Tier 3 synthesis (`Claude Sonnet 5.5`)**, shared Knowledge Base, RBAC. | Teams pay for collaboration & time saved; easily covers Tier 3 API costs. |
| **5. Enterprise (Commercial License)** | Companies needing private deployment | **Custom ($500+/mo)** | Private VPC / on-prem deployment, SSO/SAML, audit logs, custom endpoints (**Ollama / vLLM with Inkling 2 Mini or Qwen 3.5/4** / Bedrock / Azure). | High-ticket contracts with minimal ongoing token cost to you. |

---

## 4. Summary Checklist Before You Build
1. **Start at ₹0:** Chrome `ai.summarizer` + Google AI Studio (`Gemini Flash` + `gemini-embedding-001`).
2. **Design for BYOK early:** Let users paste their own OpenRouter/Gemini/OpenAI key in extension settings—this wins instant goodwill in the open-source community and cuts your hosting burn.
3. **Cache aggressively:** Deduplicate Knowledge Cards by URL + content hash so popular links are only processed once across your entire user base.
4. **Gate Tier 3 models:** Never expose `Claude Sonnet 5.5` / `Opus` / `GPT-6.3 Astra` to free-tier users; reserve them for **Team** and **Pro** plans.
