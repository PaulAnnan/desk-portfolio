// Cloudflare Worker that answers the portfolio phone (Messages and voice calls) with Claude, so the page never holds an
// API key.  POST {persona: 'paul' | 'mom' | ..., mode: 'text' | 'call' | 'incoming' | 'interview', transcript: [{who, text}]}
// -> {text}, or 429 {limited: true} once a visitor or the whole site has used up today's replies (the page then falls
// back to its scripted replies).
// Deploy: see README.md in this folder. Secret: ANTHROPIC_API_KEY. Vars: ALLOWED_ORIGIN, PER_VISITOR_DAILY, SITE_DAILY.
// Optional KV binding CHAT_KV for the daily caps.
import Anthropic from '@anthropic-ai/sdk';
import {buildPrompt} from '../chat-personas.mjs';

// Claude Haiku 5.5 for everyone: fast and about 40x cheaper than Opus. To give AI Paul the stronger model, set
// paul: 'claude-opus-5-5' (and see README.md about cost).
const MODELS = {paul: 'claude-haiku-5-5', default: 'claude-haiku-5-5'};
const MAX_TURNS = 24, MAX_CHARS = 600, MODES = ['text', 'call', 'incoming', 'interview'];

function cors(env, origin) {
  const allowed = (env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
  return {
    'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0] || 'null',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}
const json = (body, status, headers) => new Response(JSON.stringify(body), {status, headers: {...headers, 'Content-Type': 'application/json'}});

// Daily caps kept in KV: one counter per visitor (by IP) and one for the whole site. Without KV, no caps apply
// (set a spend limit in the Claude Console in any case).
async function overLimit(env, request) {
  if (!env.CHAT_KV) return false;
  const day = new Date().toISOString().slice(0, 10), ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const keys = [[`v:${day}:${ip}`, +(env.PER_VISITOR_DAILY || 40)], [`all:${day}`, +(env.SITE_DAILY || 2000)]];
  const counts = await Promise.all(keys.map(([k]) => env.CHAT_KV.get(k).then(v => +(v || 0))));
  if (counts.some((n, i) => n >= keys[i][1])) return true;
  await Promise.all(keys.map(([k], i) => env.CHAT_KV.put(k, String(counts[i] + 1), {expirationTtl: 2 * 86400})));
  return false;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '', headers = cors(env, origin);
    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers});
    if (request.method !== 'POST') return json({error: 'POST only'}, 405, headers);
    if (env.ALLOWED_ORIGIN && headers['Access-Control-Allow-Origin'] !== origin) return json({error: 'origin not allowed'}, 403, headers);

    let body; try { body = await request.json(); } catch { return json({error: 'bad json'}, 400, headers); }
    const persona = String(body.persona || ''), mode = MODES.includes(body.mode) ? body.mode : 'text';
    const transcript = (Array.isArray(body.transcript) ? body.transcript : []).slice(-MAX_TURNS)
      .filter(m => m && ['them', 'paul', 'visitor'].includes(m.who) && typeof m.text === 'string')
      .map(m => ({who: m.who, text: m.text.slice(0, MAX_CHARS)}));
    const prompt = buildPrompt(persona, transcript, mode);
    if (!prompt || !transcript.length || transcript[transcript.length - 1].who !== 'visitor') return json({error: 'bad request'}, 400, headers);
    if (await overLimit(env, request)) return json({limited: true}, 429, headers);

    // The instructions (persona, facts, style) are the same on every turn, so they go in a cached system block; only
    // the conversation changes.
    const cut = prompt.indexOf('\n\nThe conversation so far:\n');
    const system = prompt.slice(0, cut), conversation = prompt.slice(cut + 2);
    const client = new Anthropic({apiKey: env.ANTHROPIC_API_KEY});
    try {
      const response = await client.messages.create({
        model: MODELS[persona] || MODELS.default,
        max_tokens: 2000,
        output_config: {effort: 'low'},                  // short chat lines: low effort is plenty and keeps replies quick
        system: [{type: 'text', text: system, cache_control: {type: 'ephemeral'}}],
        messages: [{role: 'user', content: conversation}],
      });
      if (response.stop_reason === 'refusal') return json({text: "Hmm, I'd rather not answer that one. Try emailing Paul instead!"}, 200, headers);
      const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
      return json({text: text || '…'}, 200, headers);
    } catch (err) {
      return json({error: 'model unavailable'}, err instanceof Anthropic.RateLimitError ? 429 : 502, headers);
    }
  },
};
