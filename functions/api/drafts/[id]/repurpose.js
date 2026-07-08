// POST /api/drafts/:id/repurpose — PRD §7.4, §8.8: generates Instagram/WhatsApp/Email
// versions from the base LinkedIn post. Also returns the push/pull compliance advisory
// (§8.7.1 cr-09, §8.8) when the content item's topic is tagged exclusive and the channel is
// WhatsApp or Email — advisory only, since the tool can't block what the user does after
// copying the text (§3 non-goal: never auto-posts).

import { getSessionUser, requireAuth } from '../../../lib/session.js';
import { checkRateLimit, rateLimitedResponse } from '../../../lib/rateLimit.js';
import { generateText, LlmNotConfiguredError } from '../../../lib/llm.js';
import { getPrompt, voiceProfileBlock } from '../../../lib/prompts.js';
import { pushPullAdvisory } from '../../../lib/checks.js';
import { deserializeDraft } from '../../../lib/generate.js';

const MAX_REPURPOSES = 20;
const WINDOW_SECONDS = 60 * 60;

export async function onRequestPost(context) {
  const { request, env, params } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const draft = await env.DB.prepare('SELECT * FROM drafts WHERE id = ? AND user_id = ?')
    .bind(params.id, user.id).first();
  if (!draft) return json({ error: 'Draft not found' }, 404);
  if (!draft.base_post) return json({ error: 'Draft has no base post yet' }, 400);

  const { allowed } = await checkRateLimit(env, `draft_repurpose:${user.id}`, {
    maxAttempts: MAX_REPURPOSES,
    windowSeconds: WINDOW_SECONDS,
  });
  if (!allowed) return rateLimitedResponse();

  const profile = await env.DB.prepare('SELECT * FROM voice_profiles WHERE user_id = ?').bind(user.id).first();
  const voiceBlock = voiceProfileBlock(profile);

  let instagram, whatsapp, emailRaw;
  try {
    [instagram, whatsapp, emailRaw] = await Promise.all([
      repurposeOne(env, user.id, 'prompt_repurpose_instagram', voiceBlock, draft.base_post),
      repurposeOne(env, user.id, 'prompt_repurpose_whatsapp', voiceBlock, draft.base_post),
      repurposeOne(
        env, user.id, 'prompt_repurpose_email', voiceBlock, draft.base_post,
        '\n\nFormat your response exactly as:\nSubject: <subject line>\nBody:\n<body text>'
      ),
    ]);
  } catch (err) {
    if (err instanceof LlmNotConfiguredError) return json({ error: err.message }, 400);
    return json({ error: `Repurposing failed: ${err.message}` }, 502);
  }

  const { subject, body: emailBody } = parseEmail(emailRaw);

  await env.DB.prepare(
    `UPDATE drafts SET instagram_post = ?, whatsapp_post = ?, email_subject = ?, email_post = ? WHERE id = ?`
  ).bind(instagram, whatsapp, subject, emailBody, draft.id).run();

  const advisories = await computeAdvisories(env, draft);

  const updated = await env.DB.prepare('SELECT * FROM drafts WHERE id = ?').bind(draft.id).first();
  return json({ draft: deserializeDraft(updated), advisories });
}

async function repurposeOne(env, userId, promptKey, voiceBlock, basePost, extraInstruction = '') {
  const base = await getPrompt(env, userId, promptKey);
  const system = `${base}${extraInstruction}\n\n${voiceBlock}`;
  const { text } = await generateText(env, userId, { system, prompt: basePost, maxTokens: 800 });
  return text.trim();
}

function parseEmail(raw) {
  const subjectMatch = raw.match(/Subject:\s*(.+)/i);
  const bodyMatch = raw.match(/Body:\s*([\s\S]*)/i);
  return {
    subject: subjectMatch ? subjectMatch[1].trim() : 'Update from your CA',
    body: bodyMatch ? bodyMatch[1].trim() : raw,
  };
}

async function computeAdvisories(env, draft) {
  const contentItem = await env.DB.prepare('SELECT topic_key FROM content_items WHERE id = ?')
    .bind(draft.content_item_id).first();
  if (!contentItem?.topic_key) return {};

  const topic = await env.DB.prepare('SELECT exclusivity FROM topics WHERE key = ?')
    .bind(contentItem.topic_key).first();
  if (!topic) return {};

  const [whatsapp, email] = await Promise.all([
    pushPullAdvisory(env, { topicExclusivity: topic.exclusivity, channel: 'whatsapp' }),
    pushPullAdvisory(env, { topicExclusivity: topic.exclusivity, channel: 'email' }),
  ]);
  const advisories = {};
  if (whatsapp) advisories.whatsapp = whatsapp;
  if (email) advisories.email = email;
  return advisories;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
