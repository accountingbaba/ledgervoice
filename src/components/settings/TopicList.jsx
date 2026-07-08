import React, { useCallback, useEffect, useState } from 'react';
import * as topicsApi from '../../api/topics.js';
import { PageSpinner } from '../common/Spinner.jsx';
import { StatusBadge } from '../common/Badge.jsx';
import { SourceList } from './SourceList.jsx';

// mode="compact" (onboarding): just enable-chips, no per-source management.
// mode="full" (settings): chips + nested source list per enabled topic.
export function TopicList({ mode = 'full' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [enabling, setEnabling] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await topicsApi.getTopics();
    setData(result);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || !data) return <PageSpinner />;

  const { topics, user_sources } = data;
  const enabledTopicKeys = new Set(user_sources.map((s) => s.topic_key).filter(Boolean));

  async function handleEnable(topicKey) {
    setEnabling(topicKey);
    try {
      await topicsApi.enableTopic(topicKey);
      await load();
    } finally {
      setEnabling(null);
    }
  }

  if (mode === 'compact') {
    return (
      <div className="chip-list">
        {topics.map((topic) => {
          const isEnabled = enabledTopicKeys.has(topic.key);
          return (
            <button
              key={topic.key}
              type="button"
              className={`chip${isEnabled ? ' selected' : ''}`}
              onClick={() => !isEnabled && handleEnable(topic.key)}
              disabled={enabling === topic.key}
            >
              {isEnabled ? '✓ ' : ''}
              {topic.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div>
      {topics.map((topic) => {
        const isEnabled = enabledTopicKeys.has(topic.key);
        const topicSources = user_sources.filter((s) => s.topic_key === topic.key);
        return (
          <div className="topic-block" key={topic.key}>
            <div className="topic-block-header">
              <div>
                <strong>{topic.label}</strong>{' '}
                <StatusBadge value={topic.exclusivity} label={topic.exclusivity.replace('_', '-')} />
              </div>
              {!isEnabled && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleEnable(topic.key)}
                  disabled={enabling === topic.key}
                >
                  Enable topic
                </button>
              )}
            </div>
            {isEnabled && (
              <SourceList topicKey={topic.key} sources={topicSources} onChange={load} />
            )}
          </div>
        );
      })}
    </div>
  );
}
