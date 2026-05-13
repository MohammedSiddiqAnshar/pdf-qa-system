import React, { useState, useCallback } from 'react';
import PDFUploader from './components/PDFUploader';
import ChatInterface from './components/ChatInterface';
import DocumentViewer from './components/DocumentViewer';
import './App.css';

function App() {
  const [documents, setDocuments] = useState([]); // { name, text, pages, active }
  const [chatHistory, setChatHistory] = useState([]);
  const [isAsking, setIsAsking] = useState(false);
  const [activeDocIndex, setActiveDocIndex] = useState(0);

  const handleDocumentLoaded = useCallback((doc) => {
    setDocuments(prev => {
      const exists = prev.findIndex(d => d.name === doc.name);
      if (exists !== -1) {
        const updated = [...prev];
        updated[exists] = doc;
        return updated;
      }
      return [...prev, doc];
    });
    setActiveDocIndex(documents.length);
    setChatHistory([]);
  }, [documents.length]);

  const removeDocument = (index) => {
    setDocuments(prev => prev.filter((_, i) => i !== index));
    setActiveDocIndex(0);
    setChatHistory([]);
  };

  const activeDoc = documents[activeDocIndex];

  const handleAsk = async (question) => {
    if (!activeDoc) return;

    const userMessage = { role: 'user', content: question, timestamp: new Date() };
    setChatHistory(prev => [...prev, userMessage]);
    setIsAsking(true);

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          documentText: activeDoc.text,
          chatHistory: chatHistory
            .filter(m => m.role === 'user')
            .map((m, i) => ({
              question: m.content,
              answer: chatHistory[i * 2 + 1]?.content || '',
            }))
            .slice(-5), // last 5 turns for context
        }),
      });

      const data = await response.json();
      const answer = data.answer || data.error || 'Not available in document';

      const assistantMessage = {
        role: 'assistant',
        content: answer,
        timestamp: new Date(),
      };
      setChatHistory(prev => [...prev, assistantMessage]);
    } catch (err) {
      setChatHistory(prev => [
        ...prev,
        {
          role: 'assistant',
          content: 'Error connecting to server. Make sure the backend is running.',
          timestamp: new Date(),
          isError: true,
        },
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  const clearChat = () => setChatHistory([]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-brand">
          <span className="brand-icon">⬡</span>
          <span className="brand-name">DocuMind</span>
          <span className="brand-tag">PDF Intelligence</span>
        </div>
        {documents.length > 0 && (
          <div className="doc-tabs">
            {documents.map((doc, i) => (
              <button
                key={i}
                className={`doc-tab ${i === activeDocIndex ? 'active' : ''}`}
                onClick={() => { setActiveDocIndex(i); setChatHistory([]); }}
              >
                <span className="tab-icon">📄</span>
                <span className="tab-name">{doc.name.length > 18 ? doc.name.slice(0, 15) + '…' : doc.name}</span>
                <span className="tab-close" onClick={(e) => { e.stopPropagation(); removeDocument(i); }}>×</span>
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="app-main">
        <aside className="sidebar">
          <PDFUploader onDocumentLoaded={handleDocumentLoaded} hasDocuments={documents.length > 0} />
          {activeDoc && <DocumentViewer document={activeDoc} />}
        </aside>

        <section className="chat-section">
          {activeDoc ? (
            <ChatInterface
              chatHistory={chatHistory}
              onAsk={handleAsk}
              isAsking={isAsking}
              onClear={clearChat}
              documentName={activeDoc.name}
            />
          ) : (
            <div className="empty-state">
              <div className="empty-icon">⬡</div>
              <h2>Upload a PDF to begin</h2>
              <p>Ask any question about your document.<br />Answers are grounded strictly in the content.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
