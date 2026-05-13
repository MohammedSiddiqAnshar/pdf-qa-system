import React, { useState, useRef, useEffect } from 'react';

const SUGGESTIONS = [
  'What is this document about?',
  'Summarize the key points',
  'What are the main conclusions?',
  'List any dates or deadlines mentioned',
];

const formatTime = (date) =>
  date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const isNotFound = (text) =>
  text.toLowerCase().includes('not available in document') ||
  text.toLowerCase().includes('not found in the document') ||
  text.toLowerCase().includes('not mentioned in the document');

/**
 * ChatInterface
 * - Renders conversation history
 * - Handles question input (textarea + Enter to send)
 * - Shows typing indicator while AI responds
 * - Suggests starter questions when chat is empty
 */
const ChatInterface = ({ chatHistory, onAsk, isAsking, onClear, documentName }) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isAsking]);

  const handleSubmit = () => {
    const q = input.trim();
    if (!q || isAsking) return;
    setInput('');
    onAsk(q);
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="chat-interface">
      <div className="chat-header">
        <div className="chat-doc-name">
          Chatting with <span>📄 {documentName}</span>
        </div>
        {chatHistory.length > 0 && (
          <button className="clear-btn" onClick={onClear}>Clear chat</button>
        )}
      </div>

      <div className="messages">
        {chatHistory.length === 0 && !isAsking && (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', padding: '20px 0' }}>
            <div style={{ fontSize: '28px', marginBottom: '8px' }}>⬡</div>
            Ask anything about the document
          </div>
        )}

        {chatHistory.map((msg, i) => (
          <div key={i} className={`message ${msg.role}`}>
            <div className="msg-avatar">
              {msg.role === 'user' ? '👤' : '⬡'}
            </div>
            <div className="msg-bubble">
              <div
                className={`msg-content ${
                  msg.isError ? 'error' : msg.role === 'assistant' && isNotFound(msg.content) ? 'not-found' : ''
                }`}
              >
                {msg.content}
              </div>
              <div className="msg-time">{formatTime(msg.timestamp)}</div>
            </div>
          </div>
        ))}

        {isAsking && (
          <div className="message assistant">
            <div className="msg-avatar">⬡</div>
            <div className="msg-bubble">
              <div className="msg-content">
                <div className="typing-dots">
                  <span /><span /><span />
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="input-area">
        {chatHistory.length === 0 && (
          <div className="suggestions">
            {SUGGESTIONS.map((s, i) => (
              <button
                key={i}
                className="suggestion-chip"
                onClick={() => { setInput(s); textareaRef.current?.focus(); }}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <div className="input-row">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => {
              setInput(e.target.value);
              // Auto-resize
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px';
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question about the document…"
            disabled={isAsking}
            rows={1}
          />
          <button className="send-btn" onClick={handleSubmit} disabled={!input.trim() || isAsking} title="Send (Enter)">
            ↑
          </button>
        </div>
        <div className="input-hint">Enter to send · Shift+Enter for new line · Answers grounded strictly in the document</div>
      </div>
    </div>
  );
};

export default ChatInterface;
