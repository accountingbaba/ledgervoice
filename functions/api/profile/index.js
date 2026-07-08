// GET  /api/profile — PRD §8.2 voice/brand profile
// PATCH /api/profile

import { getSessionUser, requireAuth } from '../../lib/session.js';

const EDITABLE_FIELDS = [
  'name', 'designation', 'firm_name', 'tone', 'audience', 'signature_line', 'membership_no',
];
const JSON_ARRAY_FIELDS = ['specializations', 'banned_words', 'other_ventures'];

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  const profile = await env.DB.prepare('SELECT * FROM voice_profiles WHERE user_id = ?').bind(user.id).first();
  return json({ profile: deserialize(profile) });
}

export async function onRequestPatch(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAuth(user);
  if (authErr) return authErr;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  // PRD §8.9: selecting the ICAI official logo is gated behind self-certification — enforce
  // this server-side, not just as a UI affordance, since the UI can't be trusted alone.
  if (body.logo_choice === 'icai_official') {
    const current = await env.DB.prepare(
      'SELECT cop_self_certified FROM voice_profiles WHERE user_id = ?'
    ).bind(user.id).first();
    const willBeCertified = body.cop_self_certified !== undefined ? !!body.cop_self_certified : !!current?.cop_self_certified;
    if (!willBeCertified) {
      return json(
        { error: 'The ICAI official logo requires the Certificate of Practice self-certification checkbox to be checked first.' },
        400
      );
    }
  }

  const updates = [];
  const bindings = [];

  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) {
      updates.push(`${field} = ?`);
      bindings.push(body[field]);
    }
  }
  for (const field of JSON_ARRAY_FIELDS) {
    if (body[field] !== undefined) {
      if (!Array.isArray(body[field])) return json({ error: `${field} must be an array` }, 400);
      updates.push(`${field} = ?`);
      bindings.push(JSON.stringify(body[field]));
    }
  }
  if (body.cop_self_certified !== undefined) {
    updates.push('cop_self_certified = ?');
    bindings.push(body.cop_self_certified ? 1 : 0);
  }
  if (body.logo_choice !== undefined) {
    if (!['none', 'own', 'icai_official'].includes(body.logo_choice)) {
      return json({ error: 'logo_choice must be one of: none, own, icai_official' }, 400);
    }
    updates.push('logo_choice = ?');
    bindings.push(body.logo_choice);
  }

  if (updates.length === 0) return json({ error: 'No valid fields to update' }, 400);

  updates.push("updated_at = datetime('now')");
  bindings.push(user.id);

  await env.DB.prepare(`UPDATE voice_profiles SET ${updates.join(', ')} WHERE user_id = ?`)
    .bind(...bindings)
    .run();

  const profile = await env.DB.prepare('SELECT * FROM voice_profiles WHERE user_id = ?').bind(user.id).first();
  return json({ profile: deserialize(profile) });
}

function deserialize(profile) {
  if (!profile) return null;
  return {
    ...profile,
    specializations: safeParse(profile.specializations),
    banned_words: safeParse(profile.banned_words),
    other_ventures: safeParse(profile.other_ventures),
    cop_self_certified: !!profile.cop_self_certified,
  };
}

function safeParse(jsonStr) {
  try {
    return JSON.parse(jsonStr || '[]');
  } catch {
    return [];
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
