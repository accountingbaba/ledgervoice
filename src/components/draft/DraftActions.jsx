import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../common/Button.jsx';
import { Modal } from '../common/Modal.jsx';

export function DraftActions({ draft, actionState, onApprove, onDelete }) {
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleDelete() {
    await onDelete();
    navigate('/history');
  }

  return (
    <div className="actions">
      <Button
        variant="secondary"
        onClick={onApprove}
        loading={actionState.approve}
        disabled={!draft.base_post || draft.status === 'approved'}
      >
        {draft.status === 'approved' ? 'Approved' : 'Approve'}
      </Button>
      <Button variant="danger" onClick={() => setConfirmDelete(true)}>
        Delete
      </Button>

      <Modal
        open={confirmDelete}
        title="Delete this draft?"
        onClose={() => setConfirmDelete(false)}
        actions={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={actionState.delete}>
              Delete
            </Button>
          </>
        }
      >
        This can't be undone.
      </Modal>
    </div>
  );
}
