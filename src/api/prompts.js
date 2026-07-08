import { get, patch, del } from './client.js';

export const getPrompts = () => get('/api/prompts');
export const setPrompt = (key, value) => patch('/api/prompts', { key, value });
export const resetPrompt = (key) => del('/api/prompts', { key });
