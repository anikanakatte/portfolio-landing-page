// Contact form handling, separate from the Netlify entry point so it can be tested with a fake
// provider. It never logs names, addresses or message text.
import { createHash } from 'node:crypto';

export const LIMITS = { name: 100, email: 254, subject: 150, message: 5000 };
const MAX_BODY = 64 * 1024;
const PROVIDER = 'https://api.resend.com/emails';
const LINKEDIN = 'https://www.linkedin.com/in/anikanakatte/';
const FAILED = 'I couldn’t receive your message. Please try again or reach me on LinkedIn.';

export const isConfigured = (env) =>
  Boolean(env.RESEND_API_KEY && env.CONTACT_TO_EMAIL && env.CONTACT_FROM_EMAIL);

const oneLine = (v) => String(v ?? '').replace(/[\s\u0000-\u001f\u007f]+/g, ' ').trim();

export function validate(input) {
  const data = {
    name: oneLine(input.name),
    email: oneLine(input.email),
    subject: oneLine(input.subject),
    message: String(input.message ?? '').replace(/\r\n?/g, '\n').trim(),
  };
  const errors = {};
  if (!data.name) errors.name = 'Enter your name.';
  if (!data.email) errors.email = 'Enter your email address.';
  else if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(data.email)) {
    errors.email = 'Enter an email address like name@example.com.';
  }
  if (!data.message) errors.message = 'Enter a message.';
  for (const [field, max] of Object.entries(LIMITS)) {
    if (data[field].length > max) errors[field] = `Keep this to ${max.toLocaleString('en')} characters or fewer.`;
  }
  return { data, errors };
}

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** JSON for the enhanced form, a small page for browsers without JavaScript. */
function reply(req, status, body, headers = {}) {
  const base = { 'Cache-Control': 'no-store', ...headers };
  if (req.headers.get('accept')?.includes('application/json')) return Response.json(body, { status, headers: base });
  const heading = body.ok ? 'Thanks, your message has been received.' : 'Your message wasn’t sent';
  const lines = body.ok ? [] : body.errors ? Object.values(body.errors) : [FAILED];
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${heading}</title><body style="font:1.1rem/1.6 system-ui,sans-serif;max-width:36rem;margin:3rem auto;padding:0 1.25rem"><h1>${heading}</h1>${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join('')}<p>${body.ok ? '<a href="/">Go to the home page</a>' : `Use your browser’s back button to return to your message, or <a href="${LINKEDIN}">message me on LinkedIn</a>.`}</p></body></html>`;
  return new Response(html, { status, headers: { ...base, 'Content-Type': 'text/html; charset=utf-8' } });
}

export function createContactHandler({ env = process.env, fetch = globalThis.fetch, timeoutMs = 8000 } = {}) {
  return async (req) => {
    if (req.method !== 'POST') return reply(req, 405, { ok: false }, { Allow: 'POST' });
    const origin = req.headers.get('origin');
    if (origin && (!URL.canParse(origin) || new URL(origin).host !== new URL(req.url).host)) {
      return reply(req, 403, { ok: false });
    }

    let input;
    try {
      const raw = await req.text();
      if (raw.length > MAX_BODY) return reply(req, 413, { ok: false });
      input = req.headers.get('content-type')?.includes('application/json')
        ? JSON.parse(raw)
        : Object.fromEntries(new URLSearchParams(raw));
      if (!input || typeof input !== 'object') throw new TypeError('not an object');
    } catch {
      return reply(req, 400, { ok: false });
    }

    if (input.website) return reply(req, 400, { ok: false }); // honeypot
    const { data, errors } = validate(input);
    if (Object.keys(errors).length) return reply(req, 422, { ok: false, errors });
    if (!isConfigured(env)) {
      console.error('[contact] email delivery is not configured');
      return reply(req, 503, { ok: false });
    }

    const payload = JSON.stringify({
      from: env.CONTACT_FROM_EMAIL,
      to: [env.CONTACT_TO_EMAIL],
      reply_to: data.email,
      subject: `Website: ${data.subject || `message from ${data.name}`}`,
      text: `From: ${data.name} <${data.email}>\nSubject: ${data.subject || '(none)'}\n\n${data.message}\n`,
    });
    try {
      const res = await fetch(PROVIDER, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
          // The same message retried within 24 hours is delivered once.
          'Idempotency-Key': createHash('sha256').update(payload).digest('hex'),
        },
        body: payload,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) return reply(req, 200, { ok: true });
      console.error(`[contact] provider answered ${res.status}`);
      return reply(req, 502, { ok: false });
    } catch (err) {
      console.error(`[contact] provider request failed: ${err.name}`);
      return reply(req, 504, { ok: false });
    }
  };
}
