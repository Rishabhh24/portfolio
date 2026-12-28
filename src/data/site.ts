/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  ALL PERSONAL CONTENT LIVES HERE.
 *  Edit this file to update the site; no component needs to change.
 *
 *  Anything marked `TODO:` is a placeholder that still needs your real value.
 *  Facts come from Rishab_Lakhotra_Resume_AI_Engineer_v5.pdf.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const site = {
  url: "https://rishab-lakhotra.vercel.app", // change this if you add a custom domain
  name: "Rishab Lakhotra",
  firstName: "Rishab",
  initials: "RL",
  role: "AI / ML Engineer",
  location: "Los Angeles, CA",
  timezone: "America/Los_Angeles",
  email: "rishablakhotra24@gmail.com",
  resume: "/resume/Rishab_Lakhotra_Resume.pdf",
  links: {
    linkedin: "https://www.linkedin.com/in/rishabh-lakhotra-384b451b1/",
    github: "https://github.com/Rishabhh24",
  },
  seo: {
    title: "Rishab Lakhotra · AI / ML Engineer, Los Angeles",
    description:
      "Rishab Lakhotra is an AI / ML engineer in Los Angeles building LLM applications, agentic workflows, RAG systems and real-time computer vision. M.S. Computer Science (AI), Cal State LA.",
    ogTitle: "Rishab Lakhotra · AI / ML Engineer",
    ogDescription:
      "I build AI systems that ship: LLM apps, agents, RAG and real-time vision, measured with evals.",
  },
} as const;

/* ── Navigation (labels → section ids) ─────────────────────────────────────── */
export const nav = [
  { label: "Process", href: "#process" },
  { label: "Systems", href: "#systems" },
  { label: "AI", href: "#ai" },
  { label: "Work", href: "#work" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
] as const;

/* ── Hero ──────────────────────────────────────────────────────────────────── */
export const hero = {
  titleA: "I build AI systems,",
  titleB: "and ship them to production.",
  sub: "AI / ML Engineer · M.S. Computer Science (AI), Cal State LA",
  hi: "Hi, I'm Rishab",
  // handwritten note pointing at the particle name (hidden on phones)
  hand: ["go on,", "give it a nudge"],
  hint: "Scroll",
  // floating mono glyphs around the name
  glyphs: [
    "mAP@50 77.5", "75 ms/frame", "top_k=5", "temperature 0.2", "{ schema }", "cos θ",
    "LLM-as-judge", "MCP", "200 OK", "p95", "conf ≥ 0.75", "tool_call()", "embed()",
    "50 epochs", "F1", "→ JSON", "guardrails", "∑ tokens",
  ],
};

/* ── Intro statement (scroll-lit lines) ────────────────────────────────────── */
export const bio = {
  lead: [
    { t: "I'm an AI engineer with an " },
    { chip: "M.S. in AI" },
    { t: " from " },
    { chip: "Cal State LA" },
    { t: "." },
  ],
  lines: [
    [{ t: "I " }, { pill: "listen", tone: "blue" }, { t: " to the real problem," }],
    [{ pill: "build", tone: "pink" }, { t: " with LLMs, agents & vision," }],
    [{ t: "and " }, { pill: "ship", tone: "green" }, { t: " models that run" }],
    [{ t: "in " }, { pill: "real time", tone: "outline" }, { t: " on real hardware." }],
  ],
} as const;

/* ── Pinned pipeline section (thesis numbers are real) ─────────────────────── */
export const process = {
  titleA: "Many models,",
  titleB: "one job:",
  titleC: "systems that work.",
  frameTitle: "safety-monitor · M.S. thesis pipeline, real numbers",
  steps: [
    {
      key: "data",
      label: "Data",
      caption:
        "<b>Data.</b> 37,000 annotations across 10 PPE & hazard classes, including a set I photographed on real sites and labeled by hand.",
    },
    {
      key: "train",
      label: "Train",
      caption:
        "<b>Train.</b> YOLOv8n fine-tuned from COCO weights with mosaic & HSV augmentation over 50 epochs. Transfer learning beat training from scratch.",
    },
    {
      key: "eval",
      label: "Evaluate",
      caption:
        "<b>Evaluate.</b> 77.5% mAP@50, 87.5% precision, 70.4% recall. A 0.75 threshold, picked from F1-confidence curves, keeps false alarms low.",
    },
    {
      key: "deploy",
      label: "Deploy",
      caption:
        "<b>Deploy.</b> Live camera feeds on CPU only, ~75 ms per frame. Repeated detections collapse into single violation events, each with an evidence frame.",
    },
    {
      key: "report",
      label: "Report",
      caption:
        "<b>Report.</b> An LLM turns the event log into a plain-language shift summary, with schema-constrained output so every line traces back to a detection.",
    },
  ],
  metrics: [
    { k: "mAP@50", v: 77.5 },
    { k: "Precision", v: 87.5 },
    { k: "Recall", v: 70.4 },
  ],
} as const;

/* ── Principles (4 tiles) ──────────────────────────────────────────────────── */
export const principles = {
  titleA: "LLM systems,",
  titleB: "end to end.",
  intro:
    "I work on the whole loop, from “what does the user actually need?” to “can we trust it in production?”. Every stage has one question the system has to answer, and a model that can't answer it doesn't ship.",
  journey: [
    { n: "01", k: "Retrieve", q: "“Does it know enough?”" },
    { n: "02", k: "Reason", q: "“Is the plan sound?”" },
    { n: "03", k: "Act", q: "“Did the tool call work?”" },
    { n: "04", k: "Validate", q: "“Does it match the schema?”" },
    { n: "05", k: "Evaluate", q: "“Is it better than yesterday?”" },
    { n: "06", k: "Observe", q: "“Where does it fail?”" },
  ],
  tiles: [
    { n: "01", title: "Ground everything", text: "Retrieval with chunking & hybrid search, so answers cite context instead of guessing." },
    { n: "02", title: "Constrain the output", text: "Structured outputs and schema validation. If it doesn't parse, it doesn't reach a user." },
    { n: "03", title: "Measure, don't vibe", text: "Offline evals, LLM-as-judge and regression suites run before every prompt or model change." },
    { n: "04", title: "Make it cheap & fast", text: "Routing, caching and CPU-friendly models. Latency and cost are features too." },
  ],
  fluent: [
    { label: "Claude", c: "#d97757" },
    { label: "OpenAI", c: "#141414" },
    { label: "Gemini", c: "#1f3dff" },
    { label: "LangGraph", c: "#16a34a" },
    { label: "LlamaIndex", c: "#a855f7" },
    { label: "MCP", c: "#e5484d" },
  ],
} as const;

/* ── "AI is my canvas" cards ───────────────────────────────────────────────── */
export const craft = {
  titleA: "Models are the material.",
  titleB: "The judgment is still mine.",
  intro:
    "I treat LLMs like any other engineering component: know the failure modes, wrap them in tools, schemas and evals, and measure before shipping. The demos below are small, but each one works the way I build the real thing.",
  cards: [
    { id: "agent", tag: "Agents · tool use", title: "Agents that finish the job.", text: "Plan, call tools, observe, retry. Multi-agent workflows in LangGraph, with MCP for tools." },
    { id: "rag", tag: "RAG · vector search", title: "Retrieval that stays grounded.", text: "Embeddings, hybrid search and reranking, so answers come from the right chunk." },
    { id: "schema", tag: "Structured outputs", title: "Outputs you can parse.", text: "Schema-constrained generation and validation: every report traces back to its source data." },
    { id: "vision", tag: "Computer vision", title: "Vision in real time.", text: "Drag the threshold. That trade-off between precision and recall is the one I tuned for site safety." },
  ],
  rules: [
    { tag: "I know where it breaks", title: "Context, tools, limits.", text: "I know what a model is good at, how much context it can hold, and where I stop trusting its output." },
    { tag: "Evals before vibes", title: "Every change gets measured.", text: "Prompts and models change behind a regression suite, not a gut feeling." },
    { tag: "The bar doesn't move", title: "If it isn't grounded, it doesn't ship.", text: "AI speeds up the work. It doesn't lower the standard for what reaches users." },
  ],
} as const;

/* ── Selected work ─────────────────────────────────────────────────────────── */
export type Project = {
  id: string;
  title: string;
  kicker: string;
  period: string;
  badge?: string;
  summary: string;
  stack: string[];
  stats?: { k: string; v: string }[];
  pipeline?: string[];
  bullets: { k: string; v: string }[];
  links?: { label: string; href: string }[];
  /** Mux playback id of the demo video: plays beside the card on hover and in the case study */
  video?: string;
};

export const work = {
  titleA: "Selected",
  titleB: "work.",
  intro: "Agents, retrieval and evaluation systems, plus the research that made it into production code.",
  floating: ["Bedrock", "MCP", "RAG", "YOLOv8", "Claude", "PyTorch", "FastAPI", "Evals"],
  projects: [
    {
      id: "safety-llm",
      title: "LLM-Powered Safety Monitoring & Shift Reporting",
      kicker: "Published · ProQuest",
      period: "Aug 2025 – May 2026",
      badge: "Flagship",
      summary:
        "An end-to-end system that watches live construction-site cameras on CPU, turns detections into evidence-backed violation events, and writes plain-language shift reports with an LLM.",
      stack: ["YOLOv8", "OpenCV", "Python", "LLM", "Flask"],
      pipeline: ["Data", "Training", "Evaluation", "CPU Inference", "Deduplication", "Evidence Capture", "LLM Reporting", "Dashboard"],
      stats: [
        { k: "per frame on CPU", v: "~75 ms" },
        { k: "mAP@50", v: "77.5%" },
        { k: "precision", v: "87.5%" },
      ],
      bullets: [
        { k: "Inference", v: "Deployed the thesis model as a real-time OpenCV video service that processes live camera feeds frame by frame on CPU." },
        { k: "Deduplication & evidence", v: "Designed a temporal deduplication algorithm that collapses repeated per-frame detections into discrete violation events and auto-captures an evidence frame per event, cutting alert noise and giving supervisors proof." },
        { k: "LLM reporting", v: "Built an LLM step that converts structured event logs (class, confidence, timestamp, evidence) into plain-language shift summaries, using structured prompts and schema-constrained outputs so every report stays grounded in the detections." },
        { k: "Dashboard", v: "Shipped a Flask web app with live analytics (violations by class, shift trends, evidence review) so non-technical safety managers can act on model output." },
      ],
      links: [], // TODO: add { label: "GitHub", href: "…" } or a ProQuest link
    },
    {
      id: "syncmesh",
      video: "8YlyxjE5013uD5nCrPh65mtr2pABRN01EYlYYmwFKOXLs",
      title: "SyncMesh: Agentic Self-Healing Operations on Amazon Bedrock",
      kicker: "Agents · MCP · Open source",
      period: "Dec 2026",
      summary:
        "An on-call engineer describes an e-commerce incident in plain English. The agent diagnoses it across 11 MCP tool services, clears the blockage, triggers a sync and confirms the product is live again.",
      stack: ["Amazon Bedrock", "Strands Agents", "MCP", "AWS Lambda", "TypeScript", "Claude"],
      stats: [
        { k: "incident scenarios passed", v: "9/9" },
        { k: "avg LLM-judge score", v: "90/100" },
        { k: "MCP tool services", v: "11" },
      ],
      bullets: [
        { k: "Architecture", v: "Evolved from a direct-inference prototype to a single-Lambda monolith to a distributed MCP mesh: 13 Lambdas (11 MCP tool services, the orchestrator and a status hub) on Function URLs, each with its own least-privilege IAM role." },
        { k: "Cost-aware routing", v: "A Claude Haiku triage classifier with 12 few-shot examples writes a pre-diagnosis hint for the Claude Sonnet orchestrator, cutting exploratory tool calls and lowering tokens and latency by ~13% on ambiguous incidents. The classifier's output is checked against allow-lists so user text can't become instructions." },
        { k: "Safety", v: "Bedrock Guardrails block off-topic and prompt-injection requests, anonymize PII and flag answers not grounded in tool output. Business rules (change-freeze window, gift-item price guard, tool-call budget) run in the agent's hook layer, so the model can't talk its way around them." },
        { k: "Memory & hand-off", v: "Episodic memory lets the agent skip triage for repeat failures, but an episode is stored only after the answer passes the grounding check, and live data always outranks memory. Systemic failures go to a separate L2 Detective sub-agent with its own tools (CloudWatch, Jira)." },
        { k: "Evals", v: "Two LLM judges (Claude Opus and Haiku) score 9 incident scenarios with deterministic tool-use penalties, and calling a forbidden tool fails a scenario outright. Offline unit and flow tests cover the rules, auth and MCP layer." },
      ],
      links: [{ label: "GitHub", href: "https://github.com/Rishabhh24/syncmesh" }],
    },
    {
      id: "hybrid-rag",
      video: "oTEVW2gyyHzHkuwjJaZLiYDj4cV4yGvUu00ln01UzvczU",
      title: "hybrid-rag: Hybrid Retrieval & Rerankers for RAG",
      kicker: "RAG · Live demo · Open source",
      period: "Dec 2026",
      summary:
        "A tested toolkit for the retrieval half of RAG: BM25 + dense search with five fusion methods, multi-stage reranking up to Claude, cited answers, and an evaluation harness that shows whether each stage actually helps.",
      stack: ["Python", "BM25", "BGE embeddings", "Cross-encoders", "Claude", "FastAPI", "ONNX"],
      stats: [
        { k: "nDCG@10, up from 0.648 (BM25)", v: "0.727" },
        { k: "recall@100 (BEIR SciFact)", v: "0.972" },
        { k: "offline tests", v: "140" },
      ],
      bullets: [
        { k: "Hybrid search", v: "BM25 and dense retrieval combined with RRF, weighted, DBSF, CombSUM, CombMNZ or a query-aware dynamic weight; every result shows its rank at every stage, so rankings are explainable." },
        { k: "Reranking", v: "Configurable cascades: cross-encoder or ColBERT, then Claude listwise reranking, then MMR for diversity. Claude stages use structured outputs, and any API error falls back to the earlier ranking instead of failing." },
        { k: "Measured, not assumed", v: "nDCG, MRR, recall and MAP on BEIR, per-stage ablations and a paired-bootstrap significance test. Findings: equal-weight RRF scored below dense alone on SciFact, and the BGE cross-encoder was the only reranker with a significant gain (+0.027 nDCG@10, p = 0.02)." },
        { k: "Shipped", v: "CLI, FastAPI service, Docker image and a search page showing each stage's ranking. The live demo runs the neural pipeline on ONNX Runtime in about 200 MB, with no PyTorch." },
      ],
      links: [
        { label: "Live demo", href: "https://hybrid-rag-iota.vercel.app" },
        { label: "GitHub", href: "https://github.com/Rishabhh24/hybrid-rag" },
      ],
    },
    {
      id: "tracelab",
      video: "i9a6QqMg1UpME4yqw02iJqMRTjekGC8NzU47C3IuBxWs",
      title: "TraceLab: Agent Evaluation & Observability",
      kicker: "Evals · Live demo · Open source",
      period: "Dec 2026",
      summary:
        "A dashboard that records every step of an AI agent run (prompts, tool calls, tokens, latency, cost) and scores it against the task, so failures are easy to find and regressions fail CI before release.",
      stack: ["Python", "FastAPI", "SQLite", "React", "TypeScript", "Vite"],
      stats: [
        { k: "deterministic checks per run", v: "7" },
        { k: "CI score gate", v: "75%" },
      ],
      bullets: [
        { k: "Tracing SDK", v: "A Python SDK streams prompts, tool calls, observations, token usage, latency and estimated cost to a FastAPI + SQLite backend while the agent runs." },
        { k: "Scoring", v: "The agent never grades itself: the server checks required and forbidden tools, tool order, expected facts, citation count, and latency and cost budgets. Any failing check fails the run." },
        { k: "Dashboard", v: "Trace waterfall, JSON event inspector, budget meters, a diff against the previous run and side-by-side run comparison, with hand-rolled SVG charts and shareable URLs for every view." },
        { k: "Regression gate", v: "A CLI gate passes the good agent and fails the broken one in CI. The live demo runs in the browser on TypeScript ports of the Python scorer, and CI requires both to produce identical results." },
      ],
      links: [
        { label: "Live demo", href: "https://rishabhh24.github.io/tracelab/" },
        { label: "GitHub", href: "https://github.com/Rishabhh24/tracelab" },
      ],
    },
    {
      id: "ask-ai",
      title: "Ask my AI: a Grounded RAG Chatbot",
      kicker: "Live on this site · Open source",
      period: "Dec 2026",
      summary:
        "A chatbot that answers recruiters' questions about me in my own voice, grounded in my résumé and this site, with numbered citations that link to the source. Try it with the “Ask my AI” button.",
      stack: ["RAG", "Gemini", "Next.js", "TypeScript", "Vercel"],
      stats: [
        { k: "eval cases passing", v: "14/14" },
        { k: "typical answer", v: "~1–2 s" },
        { k: "model fallback chain", v: "3" },
      ],
      bullets: [
        { k: "Retrieval & citations", v: "Split my résumé and site into ~20 numbered source chunks. The model cites a source number after every fact, and the server returns only the sources it actually cited, so each claim links back to where it came from. At ~3.5K tokens I send the full corpus instead of running a vector search: nothing can be missed and the prompt gets cached. A retrieval step can slot in front as the corpus grows." },
        { k: "Grounding & guardrails", v: "Answers only from the sources and says so when something isn't covered instead of guessing; declines off-topic requests and prompt-injection attempts; tells visitors it's an AI." },
        { k: "Reliability", v: "Streams answers token by token, falls back across three Gemini models when one is overloaded, and protects the API with a same-origin check, per-IP rate limits and input caps. The API key never leaves the server." },
        { k: "Evals", v: "A 14-case regression suite (facts, no-invention, scope, injection) runs before every prompt or content change, and anonymous question logs show what visitors ask that the bot can't answer yet." },
      ],
      links: [{ label: "GitHub", href: "https://github.com/Rishabhh24/portfolio" }],
    },
    {
      id: "thesis",
      video: "81bhFFxuTngiX0291xJgTW00IRsd71XRjXuxtsn00iO01Zk",
      title: "AI-Powered Real-Time Construction Site Safety Monitoring",
      kicker: "M.S. Thesis · Cal State LA",
      period: "Aug 2025 – May 2026",
      summary:
        "A real-time PPE & hazard detector fine-tuned from COCO weights, built for CPU-only edge hardware and tuned to keep false alarms low.",
      stack: ["YOLOv8n", "PyTorch", "Ultralytics", "Python"],
      stats: [
        { k: "annotations", v: "37k" },
        { k: "classes", v: "10" },
        { k: "recall", v: "70.4%" },
      ],
      bullets: [
        { k: "Data", v: "Assembled a 37,000-annotation, 10-class PPE/hazard dataset combining public sources with a custom set photographed on real construction sites and hand-annotated; ran class-balance analysis to target under-represented classes." },
        { k: "Training", v: "Fine-tuned YOLOv8n from COCO-pretrained weights with mosaic/HSV augmentation over 50 epochs, choosing transfer learning over a train-from-scratch baseline after benchmarking both." },
        { k: "Evaluation", v: "77.5% mAP@50, 87.5% precision and 70.4% recall; used per-class precision/recall, F1-confidence curves and confusion matrices to select a 0.75 confidence threshold." },
        { k: "Optimization", v: "Tuned for CPU-only edge deployment at ~75 ms per frame with no GPU, so it runs on commodity site hardware." },
        { k: "Outcome", v: "Defended before a faculty committee (advisor: Dr. Mohammad Pourhomayoun); accepted and indexed on ProQuest." },
      ],
      links: [{ label: "GitHub", href: "https://github.com/Rishabhh24/Thesis" }],
    },
    {
      id: "gesture",
      video: "1PnAh9bGejGwi5b02xX6XaX3irVcZsz00201nJs02Vs8bvg",
      title: "Real-Time Hand Gesture Recognition",
      kicker: "Published · IJARSCT · Lead author",
      period: "Aug 2021 – May 2022",
      summary:
        "A real-time sign/gesture recognizer for accessibility and human-computer interaction, built on MediaPipe landmarks and a CNN.",
      stack: ["TensorFlow", "Keras", "MediaPipe", "OpenCV"],
      stats: [{ k: "accuracy", v: "90%+" }],
      bullets: [
        { k: "System", v: "Built a real-time hand-gesture recognition system (Python, OpenCV, MediaPipe landmarks, TensorFlow/Keras CNN) reaching 90%+ accuracy." },
        { k: "Robustness", v: "Improved robustness via data augmentation and per-class error analysis to find and fix failure modes." },
        { k: "Publication", v: "“Hand Sign Language Detection Using Machine Learning,” IJARSCT, Vol. 2, Issue 3, ISSN 2581-9429 (2022). Lead author." },
      ],
      links: [{ label: "GitHub", href: "https://github.com/Rishabhh24/Hand-Gesture-Reco" }],
    },
  ] satisfies Project[],
};

/* ── Experience, education, awards ─────────────────────────────────────────── */
export const about = {
  titleA: "Where I've been.",
  titleB: "Mostly in the lab.",
  intro:
    "Research by day, community by night. I've spent the last two years training models, and the same two years looking after the people around me.",
  experience: [
    {
      role: "Graduate Research Assistant",
      org: "California State University, Los Angeles",
      period: "Aug 2025 – May 2026",
      text: "M.S. thesis with Dr. Mohammad Pourhomayoun: a real-time construction-site safety detector, from dataset to deployed system.",
      tone: "blue",
    },
    {
      role: "Resident Assistant",
      org: "Housing Services · Cal State LA",
      period: "Aug 2025 – May 2026",
      text: "First point of contact for 200+ residents: resolving issues, de-escalating conflicts and hosting community events.",
      tone: "pink",
    },
    {
      role: "Student Manager (Recreation Associate III)",
      org: "U-SU Recreation · Cal State LA",
      period: "Aug 2025 – May 2026",
      text: "Supervise 4–6 staff per shift on a 25+ person team; co-lead onboarding & training; open and close the facility independently.",
      tone: "green",
    },
  ],
  education: [
    { school: "California State University, Los Angeles", degree: "M.S., Computer Science (Artificial Intelligence)", period: "2024 – 2026", note: "GPA 3.9 / 4.0" },
    { school: "Sinhgad College of Engineering, Pune", degree: "B.E., Computer Engineering", period: "2018 – 2022", note: "" },
  ],
  awards: [
    { title: "Rising Star Award", year: "2026", text: "Selected from 52 RAs for outsized single-year impact on a 10,000-student residential community." },
    { title: "U-SU Values Award for Community", year: "2026", text: "For building community and making people from different backgrounds feel they belong." },
  ],
  publications: [
    { title: "AI-Powered Real-Time Construction Site Safety Monitoring", venue: "M.S. Thesis, Cal State LA (2026) · ProQuest" },
    { title: "Hand Sign Language Detection Using Machine Learning", venue: "IJARSCT, Vol. 2, Issue 3 (2022) · Lead author" },
  ],
  skills: [
    { group: "LLM & Agentic AI", items: ["Claude · OpenAI · Gemini", "Multi-agent workflows", "Tool use", "MCP", "Structured outputs", "LangChain", "LangGraph", "LlamaIndex"] },
    { group: "RAG & Data", items: ["Embeddings", "FAISS", "Chroma", "pgvector", "Hybrid search", "Context engineering"] },
    { group: "LLMOps", items: ["Offline evals", "LLM-as-judge", "Guardrails", "Tracing", "Routing", "Cost & latency"] },
    { group: "ML & Vision", items: ["YOLOv8", "Transfer learning", "CNNs", "OpenCV", "MediaPipe", "Edge inference"] },
    { group: "Languages & Tools", items: ["Python", "C/C++", "Java", "Kotlin", "SQL", "PyTorch", "TensorFlow", "FastAPI", "Flask", "Docker", "GitHub Actions"] },
  ],
};

/* ── Footer / contact ──────────────────────────────────────────────────────── */
export const contact = {
  headA: "Based in Los Angeles.",
  headB: "Open to AI / ML & forward-deployed engineering roles.",
  madeIn: "Designed & coded in Los Angeles",
};
