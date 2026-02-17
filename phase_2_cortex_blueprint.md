# ALOS Phase 2: Project CORTEX (The Native Mind)

**Transformation Goal:** Evolve ALOS from a "Legal Operating System" into a "Legal Intelligence." Stop outsourcing critical thinking to external tools like ChatGPT. Enable ALOS to *think*, *reason*, and *act* with full context of the firm's data.

## 1. Core Vision: "Don't Copy-Paste context. ALOS already knows it."
The fundamental flaw of using ChatGPT is that you have to explain the case every time. ALOS Cortex will have persistent memory of every:
-   Case Fact & Timeline
-   Client Correspondence
-   Court Deadline
-   Firm Precedent

## 2. Technical Architecture

### A. The "Cortex" Brain (Backend)
-   **LLM Provider**: Google Gemini 2.0 Flash (Fast, large context window).
-   **Memory Store**: Supabase `pgvector` for semantic search of case files.
-   **Orchestrator**: LangChain.js or Vercel `ai` SDK for tool calling (giving the AI "hands").
    -   *Tool: `query_database`* (e.g., "Find all cases with missed deadlines")
    -   *Tool: `draft_document`* (e.g., "Write a motion to dismiss for Case #123")
    -   *Tool: `send_email`* (e.g., "Email client about the hearing")

### B. The "Omnipresent" Interface (Frontend)
-   **Global Chat Overlay**: Accessible via `Cmd+K` or floating button on every page.
-   **Context-Aware Sidebar**: When viewing a case, the chat automatically loads that case's context.
    -   *User*: "Draft an update email."
    -   *ALOS*: "Sure, referencing the motion filed yesterday..." (It knows!)

## 3. Implementation Roadmap (2 Weeks)

### Week 1: The "All-Knowing" Chat
-   [ ] **Vector Database Setup**: Enable `pgvector` and build embeddings pipeline for case documents.
-   [ ] **Chat UI**: Build the floating chat interface with streaming responses.
-   [ ] **RAG Pipeline**: Implement "Retrieval Augmented Generation" so the AI reads your database before answering.

### Week 2: The "Action-Taking" Agent
-   [ ] **Tool Integration**: Give the AI specific tools to query stats, draft invoices, and check conflicts.
-   [ ] **Document Drafting**: Generative templates for common legal filings.
-   [ ] **Voice Mode**: (Stretch Goal) Dictate notes directly to ALOS.

## 4. Why this kills the competition
Competitors (Clio, MyCase) are just databases. ALOS becomes a **Junior Associate** that works 24/7.
