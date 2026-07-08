import { useCallback, useEffect, useState } from 'react';
import { getKeys } from '../api/keys.js';

// Thin hook wrapping GET /api/keys for banners/checklists that need to know which providers
// are configured, without each caller re-implementing the fetch/loading dance.
export function useApiKeyStatus() {
  const [keys, setKeys] = useState([]);
  const [imageCapability, setImageCapability] = useState({ ok: true, reason: null });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getKeys();
      setKeys(data.keys);
      setImageCapability(data.image_capability);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const hasProvider = (provider) => keys.some((k) => k.provider === provider);
  const hasLlmKey = hasProvider('llm_claude') || hasProvider('llm_gemini');

  return { keys, imageCapability, hasLlmKey, hasProvider, loading, refresh };
}
