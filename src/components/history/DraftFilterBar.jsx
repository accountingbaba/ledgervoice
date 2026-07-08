import React from 'react';
import { Select } from '../common/Select.jsx';

export function DraftFilterBar({ status, contentType, onChange }) {
  return (
    <div className="history-filters">
      <Select
        name="status"
        label="Status"
        value={status}
        onChange={(e) => onChange({ status: e.target.value, contentType })}
      >
        <option value="">All statuses</option>
        <option value="draft">Draft</option>
        <option value="reviewed">Reviewed</option>
        <option value="approved">Approved</option>
      </Select>
      <Select
        name="contentType"
        label="Content type"
        value={contentType}
        onChange={(e) => onChange({ status, contentType: e.target.value })}
      >
        <option value="">All types</option>
        <option value="news">News commentary</option>
        <option value="concept">Concept explainer</option>
        <option value="deadline">Deadline reminder</option>
      </Select>
    </div>
  );
}
