import { useCallback, useEffect, useState } from 'react';
import * as draftsApi from '../api/drafts.js';

const EMPTY_ACTION_STATE = { edit: false, repurpose: false, approve: false, image: false, delete: false };
const EMPTY_ACTION_ERROR = { edit: null, repurpose: null, approve: null, image: null, delete: null };

// Every mutating draft endpoint returns the full updated draft object, so this hook's entire
// job is: call the endpoint, replace `draft` state from the response. No global store needed —
// there's exactly one draft in view at a time.
export function useDraft(id) {
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionState, setActionState] = useState(EMPTY_ACTION_STATE);
  const [actionError, setActionError] = useState(EMPTY_ACTION_ERROR);
  const [advisories, setAdvisories] = useState({ whatsapp: null, email: null });
  const [imageCacheBust, setImageCacheBust] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { draft: fetched } = await draftsApi.getDraft(id);
      setDraft(fetched);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = useCallback(async (key, fn) => {
    setActionState((s) => ({ ...s, [key]: true }));
    setActionError((s) => ({ ...s, [key]: null }));
    try {
      return await fn();
    } catch (err) {
      setActionError((s) => ({ ...s, [key]: err }));
      throw err;
    } finally {
      setActionState((s) => ({ ...s, [key]: false }));
    }
  }, []);

  const editDraft = useCallback(
    (instruction) =>
      runAction('edit', async () => {
        const { draft: updated } = await draftsApi.editDraft(id, instruction);
        setDraft(updated);
        return updated;
      }),
    [id, runAction]
  );

  const repurpose = useCallback(
    () =>
      runAction('repurpose', async () => {
        const { draft: updated, advisories: newAdvisories } = await draftsApi.repurposeDraft(id);
        setDraft(updated);
        setAdvisories(newAdvisories || { whatsapp: null, email: null });
        return updated;
      }),
    [id, runAction]
  );

  const approve = useCallback(
    () =>
      runAction('approve', async () => {
        const { draft: updated } = await draftsApi.approveDraft(id);
        setDraft(updated);
        return updated;
      }),
    [id, runAction]
  );

  const generateImage = useCallback(
    () =>
      runAction('image', async () => {
        const { image_r2_key } = await draftsApi.generateImage(id);
        setDraft((d) => (d ? { ...d, image_r2_key } : d));
        setImageCacheBust((n) => n + 1);
      }),
    [id, runAction]
  );

  const remove = useCallback(
    () =>
      runAction('delete', async () => {
        await draftsApi.deleteDraft(id);
      }),
    [id, runAction]
  );

  return {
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
    reload: load,
  };
}
