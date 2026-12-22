// POST https://paulcodes.org/api/contact  {name, from, subj, body}  ->  an email in Paul's inbox (Cloudflare Email Routing).
// Deploy from this folder: npx wrangler deploy
import {EmailMessage} from 'cloudflare:email';
const SENDER = 'portfolio@paulcodes.org';
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const word = s => [...s].reduce((a, c, i) => { if (i % 15) a[a.length - 1] += c; else a.push(c); return a; }, []).map(p => `=?UTF-8?B?${b64(p)}?=`).join('\r\n ');   // a header value: encoded, so it can't add headers
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
const line = (v, max) => clean(v, max).replace(/\s+/g, ' ');
const reply = (status, ok) => Response.json({ok}, {status, headers: {'Cache-Control': 'no-store'}});

export default {
  async fetch(req, env) {
    if (req.method !== 'POST') return reply(405, false);
    if (req.headers.get('Origin') !== 'https://paulcodes.org') return reply(403, false);
    if (+(req.headers.get('Content-Length') || 0) > 20000) return reply(413, false);
    const {success} = await env.LIMIT.limit({key: req.headers.get('CF-Connecting-IP') || 'unknown'});
    if (!success) return reply(429, false);
    let d; try { d = await req.json(); } catch { return reply(400, false); }
    if (d?.honey) return reply(200, true);                                   // a bot filled in the hidden field
    const name = line(d?.name, 60), from = line(d?.from, 120), subj = line(d?.subj, 60) || 'new message', body = clean(d?.body, 6000);
    if (!name || !body || !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(from)) return reply(400, false);
    const text = b64(`${body}\n\n-- \n${name}\n${from}\nSent from the contact form on paulcodes.org`).replace(/.{76}/g, '$&\r\n');
    const raw = [`From: ${word('Portfolio')} <${SENDER}>`, `To: <${env.TO}>`, `Reply-To: <${from}>`, `Subject: ${word(`Portfolio: ${subj}`)}`,
      `Message-ID: <${crypto.randomUUID()}@paulcodes.org>`, `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`, 'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', text].join('\r\n');
    try { await env.MAIL.send(new EmailMessage(SENDER, env.TO, raw)); return reply(200, true); }
    catch (e) { console.error('send failed:', e.message); return reply(502, false); }
  },
};
