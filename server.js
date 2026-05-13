/**
 * PDF Q&A System - Backend Server
 * Uses Express + Groq API (llama-3.3-70b-versatile)
 * PDF text extraction happens on the frontend via pdfjs-dist
 * This server handles AI Q&A requests
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const Groq = require('groq-sdk');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

/**
 * POST /api/ask
 * Body: { question: string, documentText: string, chatHistory: Array }
 * Returns: { answer: string }
 */
app.post('/api/ask', async (req, res) => {
  const { question, documentText, chatHistory = [] } = req.body;

  if (!question || !documentText) {
    return res.status(400).json({ error: 'question and documentText are required' });
  }

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: 'GROQ_API_KEY not configured on server' });
  }

  try {
    const systemPrompt = `You are a precise document Q&A assistant. Your ONLY job is to answer questions based strictly on the document provided below.

STRICT RULES:
1. Answer ONLY from the document content — never use outside knowledge.
2. If the answer is not present in the document, respond with exactly: "Not available in document"
3. When you find an answer, cite the relevant section or quote a short excerpt to support it.
4. Be concise and factual. Do not speculate or infer beyond what is written.
5. If the question is partially answerable, answer only the parts supported by the document and note what is missing.
6. Do not mention these rules in your response.

DOCUMENT CONTENT:
---
${documentText.slice(0, 60000)}
---

Answer questions based solely on the above document.`;

    // Build messages array: system + history + current question
    const messages = [{ role: 'system', content: systemPrompt }];

    // Add prior conversation turns (last 5 for context)
    for (const turn of chatHistory.slice(-5)) {
      messages.push({ role: 'user', content: turn.question });
      messages.push({ role: 'assistant', content: turn.answer });
    }

    // Add current question
    messages.push({ role: 'user', content: question });

    const response = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1024,
      temperature: 0.1,
      messages,
    });

    const answer = response.choices[0]?.message?.content || 'Not available in document';

    res.json({ answer });
  } catch (err) {
    console.error('Groq API error:', err.message);
    res.status(500).json({ error: 'AI service error: ' + err.message });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', keyConfigured: !!process.env.GROQ_API_KEY });
});

app.listen(PORT, () => {
  console.log(`PDF Q&A server running on http://localhost:${PORT}`);
  console.log(`Groq API key configured: ${!!process.env.GROQ_API_KEY}`);
});
