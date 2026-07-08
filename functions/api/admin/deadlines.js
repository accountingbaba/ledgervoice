// GET/POST/PATCH/DELETE /api/admin/deadlines — the statutory deadline calendar (PRD §8.12,
// §8.11) is instance-wide seed data, "a static, editable table, not a live feed" — this is
// where an admin rolls next_due_date forward as each deadline passes.

import { getSessionUser, requireAdmin } from '../../lib/session.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const rows = await env.DB.prepare(
    'SELECT id, title, category, recurrence_rule, next_due_date, reminder_days_before FROM deadlines_calendar ORDER BY next_due_date'
  ).all();
  return json({ deadlines: rows.results });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid JSON' }, 400);
  if (!body.title || !body.recurrence_rule) {
    return json({ error: 'title and recurrence_rule are required' }, 400);
  }
  if (body.next_due_date !== undefined && body.next_due_date !== null && !isValidDate(body.next_due_date)) {
    return json({ error: 'next_due_date must be an ISO date (YYYY-MM-DD) or null' }, 400);
  }

  const id = crypto.randomUUID();
  await env.DB.prepare(
    `INSERT INTO deadlines_calendar (id, title, category, recurrence_rule, next_due_date, reminder_days_before)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).bind(
    id, body.title, body.category || null, body.recurrence_rule,
    body.next_due_date || null, body.reminder_days_before ?? 7
  ).run();

  return json({ success: true, id });
}

export async function onRequestPatch(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid JSON' }, 400);
  if (!body.id) return json({ error: 'id is required' }, 400);
  if (body.next_due_date !== undefined && body.next_due_date !== null && !isValidDate(body.next_due_date)) {
    return json({ error: 'next_due_date must be an ISO date (YYYY-MM-DD) or null' }, 400);
  }

  // next_due_date is a field an admin can legitimately want to clear back to NULL — that's
  // different from simply not sending it in the PATCH body, so this can't use the same
  // COALESCE(?, column)-on-every-field shortcut the other admin routes use (that would make
  // "clear the date" indistinguishable from "field omitted", and vice versa). Read-merge-write
  // instead: only fields actually present in the body are changed.
  const existing = await env.DB.prepare('SELECT * FROM deadlines_calendar WHERE id = ?').bind(body.id).first();
  if (!existing) return json({ error: 'Deadline not found' }, 404);

  const merged = {
    title: body.title ?? existing.title,
    category: 'category' in body ? body.category : existing.category,
    recurrence_rule: body.recurrence_rule ?? existing.recurrence_rule,
    next_due_date: 'next_due_date' in body ? body.next_due_date : existing.next_due_date,
    reminder_days_before: body.reminder_days_before ?? existing.reminder_days_before,
  };

  await env.DB.prepare(
    `UPDATE deadlines_calendar SET
       title = ?, category = ?, recurrence_rule = ?, next_due_date = ?, reminder_days_before = ?
     WHERE id = ?`
  ).bind(
    merged.title, merged.category, merged.recurrence_rule,
    merged.next_due_date, merged.reminder_days_before, body.id
  ).run();

  return json({ success: true });
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const user = await getSessionUser(request, env);
  const authErr = requireAdmin(user);
  if (authErr) return authErr;

  const body = await readJson(request);
  if (!body) return json({ error: 'Invalid JSON' }, 400);
  if (!body.id) return json({ error: 'id is required' }, 400);

  const result = await env.DB.prepare('DELETE FROM deadlines_calendar WHERE id = ?').bind(body.id).run();
  if (result.meta.changes === 0) return json({ error: 'Deadline not found' }, 404);
  return json({ success: true });
}

function isValidDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(value).getTime());
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
