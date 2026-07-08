// Shared helpers between draft generation (api/drafts POST) and editing
// (api/drafts/[id]/edit.js) — both need to run the same check suite and both need to turn a
// content_item row into a concrete prompt for the LLM.

import { scoreSeo, scoreAeo, checkPlagiarism, checkIcaiCompliance, runPersonaPanel } from './checks.js';

export function contentItemPrompt(contentItem) {
  if (contentItem.type === 'news') {
    return `Source article: ${contentItem.label}\nURL: ${contentItem.source_ref}\nSummary: ${contentItem.summary}\n\nDraft the post based on this.`;
  }
  if (contentItem.type === 'concept') {
    return `Concept: ${contentItem.label}\n${contentItem.summary}`;
  }
  return `Deadline: ${contentItem.label}\n${contentItem.summary}`;
}

// Runs every check in §8.7 and returns the exact shape the drafts table expects.
export async function runAllChecks(env, userId, text, { topicLabel, profile } = {}) {
  const seo = scoreSeo(text, { keywords: topicLabel ? [topicLabel] : [] });
  const aeo = scoreAeo(text);
  const [plagiarism, icai, persona] = await Promise.all([
    checkPlagiarism(env, userId, text),
    checkIcaiCompliance(env, text, profile),
    runPersonaPanel(env, userId, text),
  ]);

  return {
    seo_score: seo.score,
    aeo_score: aeo.score,
    plagiarism_flag: plagiarism.flag,
    icai_flag: icai.flag,
    icai_notes: icai.notes,
    persona_panel: persona,
  };
}

// Shared row deserializer — every drafts/* route returns a draft in this shape.
export function deserializeDraft(draft) {
  if (!draft) return null;
  return {
    ...draft,
    icai_notes: safeParse(draft.icai_notes, []),
    persona_panel: safeParse(draft.persona_panel, {}),
  };
}

function safeParse(jsonStr, fallback) {
  try {
    return JSON.parse(jsonStr ?? JSON.stringify(fallback));
  } catch {
    return fallback;
  }
}
