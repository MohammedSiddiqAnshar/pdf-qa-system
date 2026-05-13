# DocuMind — AI-Powered PDF Q&A System

> Upload a PDF. Ask questions. Get answers grounded strictly in your document.

---

## Overview

DocuMind is a full-stack web application that lets users upload PDF documents and ask natural-language questions about them. The AI answers **only** from the document's content — it will never fabricate information or use outside knowledge.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 |
| PDF Parsing | pdfjs-dist (runs in-browser, no server upload needed) |
| Backend | Node.js + Express |
| AI Model | Anthropic Claude (claude-sonnet-4-20250514) |
| Styling | Custom CSS (dark editorial theme) |

---

## Features

### Mandatory
- ✅ **PDF Upload** — Drag-and-drop or click-to-browse; validates file type and size (≤20 MB)
- ✅ **Text Extraction** — pdfjs-dist extracts text per-page in the browser
- ✅ **AI Q&A** — Claude answers strictly from document; returns `"Not available in document"` when content is absent
- ✅ **Chat Interface** — Multi-turn conversation with message history, typing indicator, timestamps

### Nice-to-Have (implemented)
- ✅ **Page references** — Document sidebar shows per-page text previews with page numbers
- ✅ **Chat history** — Last 5 Q&A turns sent with each request for context-aware follow-ups
- ✅ **Multiple PDFs** — Upload multiple documents; switch between them via tabs
- ✅ **Suggested questions** — Starter prompts shown when chat is empty

---

## AI Approach

### Model
`claude-sonnet-4-20250514` — Anthropic's Claude Sonnet, chosen for its strong instruction-following and grounding capabilities.

### Prompt Design

The system uses a strict **system prompt** that:

1. Establishes the assistant's role as a "precise document Q&A assistant"
2. Injects the full extracted document text into the system prompt
3. States explicit rules the model must follow

```
You are a precise document Q&A assistant. Your ONLY job is to answer 
questions based strictly on the document provided below.

STRICT RULES:
1. Answer ONLY from the document content — never use outside knowledge.
2. If the answer is not present in the document, respond with exactly: 
   "Not available in document"
3. When you find an answer, cite the relevant section or quote a short 
   excerpt to support it.
4. Be concise and factual. Do not speculate or infer beyond what is written.
5. If the question is partially answerable, answer only the parts supported 
   by the document and note what is missing.

DOCUMENT CONTENT:
---
{extracted_document_text}
---
```

### How Hallucinations Are Prevented

| Strategy | Implementation |
|----------|---------------|
| **Closed-context system prompt** | The entire document text is placed in the system prompt. Claude is instructed that this is its only knowledge source. |
| **Explicit fallback instruction** | Rule #2 mandates the exact phrase `"Not available in document"` when content is absent — no hedging or guessing allowed. |
| **No external tool calls** | The backend makes no web searches or retrieval calls; Claude only sees the PDF text. |
| **Partial-answer rule** | Rule #5 prevents the model from "filling in" missing parts with assumptions. |
| **Front-end visual signal** | Messages containing "not available in document" are styled differently (muted/italic) to visually distinguish them from real answers. |
| **Text truncation guard** | Documents over 80,000 characters are truncated to avoid the model reasoning over garbled/overflowed context. |

### Multi-turn Context
The last 5 Q&A turns are sent as `messages` history with each request, enabling follow-up questions like "Can you elaborate on that?" while keeping the closed-context constraint.

---

## Project Structure

```
pdf-qa-system/
├── server.js              # Express backend — /api/ask endpoint
├── server-package.json    # Backend dependencies (rename to package.json for server)
├── package.json           # React frontend dependencies
├── .env.example           # Environment variable template
├── public/
│   └── index.html
└── src/
    ├── App.js             # Root component, state, routing
    ├── App.css            # All styles
    ├── index.js           # React entry point
    └── components/
        ├── PDFUploader.js   # File upload + pdfjs text extraction
        ├── ChatInterface.js # Conversation UI + input
        └── DocumentViewer.js # Page-by-page sidebar preview
```

---

## Setup & Running

### Prerequisites
- Node.js 18+
- An Anthropic API key (get one at https://console.anthropic.com)

### 1. Clone / extract the project
```bash
cd pdf-qa-system
```

### 2. Set up the backend
```bash
# Copy server-package.json as the server's package.json
cp server-package.json server/package.json
mkdir -p server && cp server.js server/
cd server
npm install

# Set your API key
cp ../.env.example .env
# Edit .env and add your ANTHROPIC_API_KEY

npm start   # Runs on http://localhost:3001
```

### 3. Set up the frontend (new terminal)
```bash
cd pdf-qa-system   # project root
npm install
npm start          # Runs on http://localhost:3000
```

The React app proxies `/api/*` requests to `localhost:3001` (configured in `package.json`).

### Quick start (single folder)
If running both from the same folder:
```bash
# Terminal 1 — backend
ANTHROPIC_API_KEY=your_key node server.js

# Terminal 2 — frontend
npm start
```

---

## API Reference

### `POST /api/ask`

**Request body:**
```json
{
  "question": "What is the document about?",
  "documentText": "...(full extracted PDF text)...",
  "chatHistory": [
    { "question": "prior question", "answer": "prior answer" }
  ]
}
```

**Response:**
```json
{
  "answer": "The document is about..."
}
```

**Error response:**
```json
{ "error": "Description of error" }
```

---

## AI Tool Usage Disclosure

This project was built with assistance from **Claude (Anthropic)** as an AI coding tool:
- Component architecture and styling were designed with Claude's assistance
- The anti-hallucination prompt strategy was developed collaboratively
- All code has been reviewed and is functional as written

---

## Limitations

- **Image-based PDFs** (scanned documents without OCR) will show an error since pdfjs cannot extract text from images
- **Very large documents** (>80k characters) are truncated to fit within the context window
- **Complex layouts** (multi-column PDFs, tables) may have imperfect text extraction order
