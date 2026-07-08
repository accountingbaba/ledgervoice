import React from 'react';
import { ContentItemCard } from './ContentItemCard.jsx';

const TYPE_LABELS = {
  news: 'News & regulatory updates',
  concept: 'Concept explainers',
  deadline: 'Upcoming deadlines',
};

export function ContentGroup({ type, items, onDismissed }) {
  if (items.length === 0) return null;

  return (
    <div className="content-group">
      <h3 className="content-group-title">{TYPE_LABELS[type] || type}</h3>
      {items.map((item) => (
        <ContentItemCard key={item.id} item={item} onDismissed={onDismissed} />
      ))}
    </div>
  );
}
