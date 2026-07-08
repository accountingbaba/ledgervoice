import { get, post, patch, del } from './client.js';

export const getTopics = () => get('/api/topics');
export const enableTopic = (topicKey) => post('/api/topics/enable', { topic_key: topicKey });
export const addSource = (topicKey, url) => post('/api/topics/sources', { topic_key: topicKey, url });
export const setSourceEnabled = (id, enabled) => patch('/api/topics/sources', { id, enabled });
export const deleteSource = (id) => del('/api/topics/sources', { id });
