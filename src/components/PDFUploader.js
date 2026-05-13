import React, { useState, useRef, useCallback } from 'react';

/**
 * PDFUploader
 * - Accepts PDF files via click or drag-and-drop
 * - Extracts text per-page using pdfjs-dist (runs in browser, no server needed)
 * - Calls onDocumentLoaded({ name, text, pages, pageCount, wordCount })
 */
const PDFUploader = ({ onDocumentLoaded, hasDocuments }) => {
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [message, setMessage] = useState('');
  const inputRef = useRef();

  const extractText = useCallback(async (file) => {
    setStatus('loading');
    setProgress(5);
    setMessage('Loading PDF library…');

    try {
      // Dynamically import pdfjs to keep bundle efficient
      const pdfjs = await import('pdfjs-dist/build/pdf');
      const pdfjsWorker = await import('pdfjs-dist/build/pdf.worker.entry');
      pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker;

      setProgress(20);
      setMessage('Reading file…');

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
      const pageCount = pdf.numPages;

      const pages = [];
      let fullText = '';

      for (let i = 1; i <= pageCount; i++) {
        setProgress(20 + Math.round((i / pageCount) * 70));
        setMessage(`Extracting page ${i} of ${pageCount}…`);

        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items.map(item => item.str).join(' ');

        pages.push({ number: i, text: pageText });
        fullText += `\n\n[Page ${i}]\n${pageText}`;
      }

      const wordCount = fullText.trim().split(/\s+/).filter(Boolean).length;

      if (wordCount < 10) {
        throw new Error('PDF appears to be image-based or has no extractable text.');
      }

      setProgress(100);
      setStatus('success');
      setMessage(`✓ Extracted ${wordCount.toLocaleString()} words from ${pageCount} pages`);

      onDocumentLoaded({
        name: file.name,
        text: fullText.trim(),
        pages,
        pageCount,
        wordCount,
      });
    } catch (err) {
      setStatus('error');
      setMessage(err.message || 'Failed to process PDF');
      setProgress(0);
    }
  }, [onDocumentLoaded]);

  const handleFile = useCallback((file) => {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setStatus('error');
      setMessage('Only PDF files are supported.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setStatus('error');
      setMessage('File too large. Max size: 20 MB.');
      return;
    }
    extractText(file);
  }, [extractText]);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const onDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);
  const onInputChange = (e) => handleFile(e.target.files[0]);

  return (
    <div className="pdf-uploader">
      <div className="uploader-title">
        {hasDocuments ? '+ Add Document' : 'Document'}
      </div>

      <div
        className={`drop-zone ${dragging ? 'dragging' : ''}`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={onInputChange}
          onClick={e => e.stopPropagation()}
        />
        <span className="drop-icon">📎</span>
        <div className="drop-text">Drop PDF here or click to browse</div>
        <div className="drop-hint">Max 20 MB · PDF only</div>
      </div>

      {status === 'loading' && (
        <div className="upload-progress">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <div className="progress-label">{message}</div>
        </div>
      )}
      {status === 'error' && <div className="upload-error">⚠ {message}</div>}
      {status === 'success' && <div className="upload-success">{message}</div>}
    </div>
  );
};

export default PDFUploader;
