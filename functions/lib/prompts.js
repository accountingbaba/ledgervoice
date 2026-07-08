// Bundled default system prompts + per-user/instance override resolution — PRD §8.6:
// "System prompt is user-editable... with a sensible bundled default per content type."
//
// Resolution order for a given key: user override (prompts.user_id = user) → instance
// default stored in the table (prompts.user_id IS NULL, seeded by an admin) → the hard-coded
// DEFAULT_PROMPTS fallback below, so the tool works out of the box before anyone has touched
// Settings > Prompts (§7.6, §8.11).

export const DEFAULT_PROMPTS = {
  prompt_news_commentary:
    'You are drafting a LinkedIn post for a Chartered Accountant, giving their first-person ' +
    'professional take on a piece of recent regulatory/industry news. Summarize what changed, ' +
    'then explain why it matters to the target audience in plain language. Do not invent facts ' +
    'not present in the source material provided.',
  prompt_concept_explainer:
    'You are drafting an educational LinkedIn post for a Chartered Accountant, explaining a tax/' +
    'compliance concept to their audience in plain, accessible language. Use a concrete example ' +
    'where it aids understanding. This is evergreen educational content, not news commentary.',
  prompt_deadline_reminder:
    'You are drafting a LinkedIn reminder post for a Chartered Accountant, alerting their audience ' +
    'to an upcoming statutory compliance deadline. State the deadline clearly, who it applies to, ' +
    'and the consequence of missing it. Keep urgency professional, not alarmist.',
  prompt_edit:
    'You are revising an existing LinkedIn post for a Chartered Accountant based on a specific ' +
    'edit instruction. Apply only the requested change — preserve the rest of the post\'s content, ' +
    'structure, and voice unless the instruction says otherwise.',
  prompt_repurpose_instagram:
    'Rewrite the following approved LinkedIn post as an Instagram caption for the same Chartered ' +
    'Accountant. Shorter, punchier, with 5-8 relevant hashtags at the end. Keep the core message intact.',
  prompt_repurpose_whatsapp:
    'Rewrite the following approved LinkedIn post as a WhatsApp message for the same Chartered ' +
    'Accountant. Short paragraphs, no hashtags, conversational but still professional.',
  prompt_repurpose_email:
    'Rewrite the following approved LinkedIn post as a short email newsletter item for the same ' +
    'Chartered Accountant. Return a subject line and a body. The body may be slightly longer than ' +
    'the LinkedIn version but should stay focused on one idea.',
  prompt_persona_panel:
    'You are a panel of three reviewers reading a LinkedIn post drafted by a Chartered Accountant, ' +
    'each giving an independent verdict on its engagement quality (not compliance — that is checked ' +
    'separately). The personas are: "Target Client" (a small business owner or individual taxpayer ' +
    'deciding whether this post is useful/trustworthy), "Fellow Professional" (another CA judging ' +
    'technical credibility), and "Practice Growth Reviewer" (judging whether this content builds ' +
    'the author\'s professional reputation over time). For each persona return a score 0-100 and a ' +
    'one-sentence verdict. Then return an overall recommendation, one of: "post_as_is", ' +
    '"post_with_one_change", "rewrite_required".',
};

export async function getPrompt(env, userId, key) {
  const row = await env.DB.prepare(
    'SELECT value FROM prompts WHERE key = ? AND (user_id = ? OR user_id IS NULL) ORDER BY user_id IS NULL ASC LIMIT 1'
  ).bind(key, userId).first();
  return row?.value || DEFAULT_PROMPTS[key] || '';
}

// Renders the voice/brand profile (PRD §8.2) into a system-prompt block so generated
// content sounds like the specific CA, not a generic template.
export function voiceProfileBlock(profile) {
  if (!profile) return '';
  const specializations = safeParse(profile.specializations).join(', ') || 'general practice';
  const bannedWords = safeParse(profile.banned_words);
  const lines = [
    `Author: ${profile.name || 'a Chartered Accountant'}${profile.designation ? `, ${profile.designation}` : ''}${profile.firm_name ? ` at ${profile.firm_name}` : ''}.`,
    `Specialization area(s): ${specializations}.`,
    `Tone: ${profile.tone || 'conversational'}.`,
    `Target audience: ${profile.audience || 'sme_clients'}.`,
  ];
  if (profile.signature_line) lines.push(`Sign off with: "${profile.signature_line}".`);
  if (bannedWords.length) lines.push(`Never use these words/phrases: ${bannedWords.join(', ')}.`);
  return lines.join(' ');
}

export async function buildGenerationSystemPrompt(env, userId, contentType, profile) {
  const key = { news: 'prompt_news_commentary', concept: 'prompt_concept_explainer', deadline: 'prompt_deadline_reminder' }[contentType];
  const base = await getPrompt(env, userId, key);
  return `${base}\n\n${voiceProfileBlock(profile)}\n\nWrite only the post text — no preamble, no explanation of what you did.`;
}

function safeParse(jsonStr) {
  try {
    return JSON.parse(jsonStr || '[]');
  } catch {
    return [];
  }
}
