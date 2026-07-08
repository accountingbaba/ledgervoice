import { get, post, del } from './client.js';

export const getKeys = () => get('/api/keys');
export const setKey = (provider, value) => post('/api/keys', { provider, value });
export const deleteKey = (provider) => del('/api/keys', { provider });

export const KEY_PROVIDERS = [
  { value: 'llm_claude', label: 'Claude (LLM)', group: 'llm' },
  { value: 'llm_gemini', label: 'Gemini (LLM)', group: 'llm' },
  { value: 'search_tavily', label: 'Tavily (Search)', group: 'search' },
  { value: 'image_gemini', label: 'Gemini (Image)', group: 'image' },
  { value: 'email_resend', label: 'Resend (Email)', group: 'email', instanceLevel: true },
  { value: 'email_brevo', label: 'Brevo (Email)', group: 'email', instanceLevel: true },
];
