import React from 'react';

/**
 * DocumentViewer
 * Shows document stats and a scrollable page-by-page preview.
 * Each page shows its number and a short text snippet.
 * Satisfies "show page number references" nice-to-have.
 */
const DocumentViewer = ({ document }) => {
  if (!document) return null;

  const { name, pages, pageCount, wordCount } = document;

  return (
    <div className="doc-viewer">
      <div className="doc-viewer-title">Document Preview</div>

      <div className="doc-stats">
        <div className="stat-row">
          <span className="stat-label">File</span>
          <span className="stat-value" title={name}>{name.length > 20 ? name.slice(0, 18) + '…' : name}</span>
        </div>
        <div className="stat-row">
          <span className="stat-label">Pages</span>
          <span className="stat-value">{pageCount}</span>
        </div>
        <div className="stat-row">
          <span className="stat-label">Words</span>
          <span className="stat-value">{wordCount?.toLocaleString()}</span>
        </div>
      </div>

      <div className="page-list">
        {pages.map((page) => (
          <div key={page.number} className="page-item">
            <div className="page-num">Page {page.number}</div>
            <div className="page-preview">
              {page.text.trim().slice(0, 120) || '(no text on this page)'}
              {page.text.trim().length > 120 ? '…' : ''}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DocumentViewer;
