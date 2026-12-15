/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  EXTRA KNOWLEDGE FOR THE CHATBOT
 *  The bot already reads everything in site.ts. Put anything else it should
 *  know here: details from the résumé that the site doesn't show, and answers
 *  to the questions people actually ask.
 *
 *  An FAQ entry with an empty answer is skipped, so the bot says it doesn't
 *  know instead of guessing. Fill them in whenever you like.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const knowledge = {
  contact: {
    phone: "+1 626-438-7402",
    preferred: "Email is the fastest way to reach me.",
  },

  // details from Rishab_Lakhotra_Resume_AI_Engineer_v5.pdf that the site leaves out
  resume: [
    {
      title: "Education dates",
      text: "M.S. in Computer Science (Artificial Intelligence) at California State University, Los Angeles, Aug 2024 – May 2026, GPA 3.9/4.0. B.E. in Computer Engineering at Sinhgad College of Engineering, Pune, India, Aug 2018 – May 2022.",
    },
    {
      title: "Full skills list",
      text: [
        "Languages: Python, C/C++, Java, Kotlin, SQL, HTML/CSS.",
        "LLM & agentic AI: LLM app development (Claude, OpenAI, Gemini APIs), agentic and multi-agent workflows, tool use / function calling, Model Context Protocol (MCP), structured outputs, prompt engineering, LangChain, LangGraph, LlamaIndex.",
        "RAG & data: retrieval-augmented generation, embeddings, vector databases (FAISS, Chroma, pgvector), chunking, hybrid search, context engineering.",
        "LLMOps & reliability: LLM evals (offline evals, LLM-as-judge, regression suites), guardrails and output validation, observability / tracing, LLM gateway and routing, cost and latency optimization, failure-mode analysis.",
        "ML & computer vision: object detection (YOLOv8), transfer learning, CNNs, data augmentation, model evaluation (mAP, precision/recall, F1-confidence), edge / CPU inference optimization, real-time video pipelines.",
        "Frameworks & tools: PyTorch (Ultralytics), TensorFlow, Keras, OpenCV, MediaPipe, Pandas, NumPy, Flask, FastAPI, REST APIs, Docker, Git, GitHub Actions (CI/CD).",
      ].join(" "),
    },
    {
      title: "Resident Assistant, in more detail",
      text: "As a Resident Assistant (Housing Services, Cal State LA, Aug 2025 – May 2026) I'm the first point of contact for 200+ residents. I resolve requests and complaints with a listen, clarify, resolve, escalate approach, de-escalate conflicts in real time, and plan, promote and host community events. I was selected from 52 RAs for the Rising Star Award (2026).",
    },
    {
      title: "Student Manager, in more detail",
      text: "As Student Manager (Recreation Associate III, U-SU Recreation, Cal State LA, Aug 2025 – May 2026) I supervise 4–6 student staff per shift on a 25+ person team through shift briefings, on-shift coaching and written performance feedback. I co-lead new-hire orientation and training in policies, customer service and risk management, and support recruitment and selection. I open and close the facility independently without professional staff, handle conflicts and emergencies per protocol, and help build assessment instruments that measure program effectiveness and participant satisfaction.",
    },
    {
      title: "Thesis outcome",
      text: "My M.S. thesis was defended before a faculty committee, accepted and indexed on ProQuest, and then carried into the deployed LLM-powered safety monitoring and shift reporting system.",
    },
  ],

  // TODO: fill these in; empty answers are left out of the bot's knowledge
  faq: [
    { q: "What kind of roles are you looking for?", a: "AI / ML engineering and forward-deployed engineering roles: building LLM applications, agents, RAG systems and computer vision that ship to production." },
    { q: "Are you open to relocating or remote work?", a: "Yes" },
    { q: "What is your work authorization status?", a: "OPT" },
    { q: "When can you start?", a: "Immediate" },
    { q: "What do you do outside of work?", a: "I play Pickleball, Gym, Backpacking, Camping, Fishing." },
  ],
};
