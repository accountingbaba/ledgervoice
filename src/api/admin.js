import { get, post, patch, del } from './client.js';

export const getUsers = () => get('/api/admin/users');
export const setUserActive = (id, active) => patch('/api/admin/users', { id, active });

export const getPrompts = () => get('/api/admin/prompts');
export const setPrompt = (key, value) => patch('/api/admin/prompts', { key, value });

export const getSources = () => get('/api/admin/sources');
export const createTopic = (key, label, exclusivity) =>
  post('/api/admin/sources', { kind: 'topic', key, label, exclusivity });
export const updateTopic = (key, fields) => patch('/api/admin/sources', { kind: 'topic', key, ...fields });
export const deleteTopic = (key) => del('/api/admin/sources', { kind: 'topic', key });
export const createCuratedSource = (topicKey, domain, label) =>
  post('/api/admin/sources', { kind: 'source', topic_key: topicKey, domain, label });
export const updateCuratedSource = (id, fields) => patch('/api/admin/sources', { kind: 'source', id, ...fields });
export const deleteCuratedSource = (id) => del('/api/admin/sources', { kind: 'source', id });

export const getComplianceRules = () => get('/api/admin/compliance-rules');
export const createComplianceRule = (rule) => post('/api/admin/compliance-rules', rule);
export const updateComplianceRule = (id, fields) => patch('/api/admin/compliance-rules', { id, ...fields });
export const deleteComplianceRule = (id) => del('/api/admin/compliance-rules', { id });

export const getDeadlines = () => get('/api/admin/deadlines');
export const createDeadline = (deadline) => post('/api/admin/deadlines', deadline);
export const updateDeadline = (id, fields) => patch('/api/admin/deadlines', { id, ...fields });
export const deleteDeadline = (id) => del('/api/admin/deadlines', { id });
