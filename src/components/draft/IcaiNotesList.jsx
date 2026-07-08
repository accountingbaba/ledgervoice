import React from 'react';

export function IcaiNotesList({ notes }) {
  if (!notes || notes.length === 0) {
    return <p className="field-hint">No compliance notes — nothing flagged.</p>;
  }

  return (
    <div className="icai-notes">
      {notes.map((note, i) => (
        <div className={`icai-note ${note.severity}`} key={i}>
          <div>
            <span className="category">{note.category.replace(/_/g, ' ')}</span>
            {note.note}
          </div>
        </div>
      ))}
    </div>
  );
}
