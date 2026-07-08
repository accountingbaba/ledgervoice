import React from 'react';
import { useParams } from 'react-router-dom';
import { useDraft } from '../hooks/useDraft.js';
import { PageSpinner } from '../components/common/Spinner.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { Card } from '../components/common/Card.jsx';
import { DraftHeader } from '../components/draft/DraftHeader.jsx';
import { ScoreRow } from '../components/draft/ScoreRow.jsx';
import { IcaiNotesList } from '../components/draft/IcaiNotesList.jsx';
import { PersonaPanel } from '../components/draft/PersonaPanel.jsx';
import { EditBox } from '../components/draft/EditBox.jsx';
import { RepurposeAction } from '../components/draft/RepurposeAction.jsx';
import { ChannelTabs } from '../components/draft/ChannelTabs.jsx';
import { ImagePanel } from '../components/draft/ImagePanel.jsx';
import { PerformancePanel } from '../components/draft/PerformancePanel.jsx';

export function DraftWorkspacePage() {
  const { id } = useParams();
  const {
    draft,
    loading,
    error,
    actionState,
    actionError,
    advisories,
    imageCacheBust,
    editDraft,
    repurpose,
    approve,
    generateImage,
    remove,
  } = useDraft(id);

  if (loading) return <PageSpinner />;

  if (error || !draft) {
    return <EmptyState title="Draft not found" body="This draft may have been deleted." />;
  }

  return (
    <div className="draft-workspace">
      <DraftHeader draft={draft} actionState={actionState} onApprove={approve} onDelete={remove} />

      <Card>
        <ScoreRow draft={draft} />
      </Card>

      <Card>
        <h3 style={{ marginBottom: 'var(--space-3)' }}>Compliance notes</h3>
        <IcaiNotesList notes={draft.icai_notes} />
      </Card>

      <Card>
        <h3 style={{ marginBottom: 'var(--space-3)' }}>Persona panel</h3>
        <PersonaPanel personaPanel={draft.persona_panel} />
      </Card>

      <Card>
        <ChannelTabs draft={draft} advisories={advisories} />
        <div style={{ marginTop: 'var(--space-4)' }}>
          <EditBox
            draft={draft}
            loading={actionState.edit}
            error={actionError.edit}
            onEdit={editDraft}
          />
        </div>
      </Card>

      <Card>
        <h3 style={{ marginBottom: 'var(--space-3)' }}>Repurpose to other channels</h3>
        <RepurposeAction
          draft={draft}
          loading={actionState.repurpose}
          error={actionError.repurpose}
          onRepurpose={repurpose}
        />
      </Card>

      <Card>
        <h3 style={{ marginBottom: 'var(--space-3)' }}>Image</h3>
        <ImagePanel
          draft={draft}
          loading={actionState.image}
          error={actionError.image}
          cacheBust={imageCacheBust}
          onGenerate={generateImage}
        />
      </Card>

      {draft.status === 'approved' && (
        <Card>
          <h3 style={{ marginBottom: 'var(--space-3)' }}>Performance</h3>
          <PerformancePanel draftId={draft.id} />
        </Card>
      )}
    </div>
  );
}
