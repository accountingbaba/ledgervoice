import React from 'react';
import { CopyButton } from '../common/CopyButton.jsx';

export function BasePostView({ text, title = 'LinkedIn post' }) {
  return (
    <div>
      <div className="post-view-header">
        <h3>{title}</h3>
        <CopyButton text={text} />
      </div>
      <p className="post-view">{text || 'No content yet.'}</p>
    </div>
  );
}
