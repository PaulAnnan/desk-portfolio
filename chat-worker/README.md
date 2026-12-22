# Phone chat worker

Answers the portfolio phone (Messages texts and voice calls) with Claude, so your website never holds an API key.
Every character uses **Claude Haiku 5.5** at low effort: a reply costs a fraction of a cent. The personas and
instructions live in `../chat-personas.mjs`, shared with the page. The voices themselves are the browser's built-in
speech, which is free.

## Deploy (once)

1. Get an Anthropic API key in the Claude Console (console.anthropic.com → API keys). It's billed to your Console
   organization, separately from a claude.ai plan. **Set a monthly spend limit there** (e.g. $5).
2. In this folder:
   ```
   npm install
   npx wrangler login
   npx wrangler secret put ANTHROPIC_API_KEY
   ```
3. Daily caps (recommended): `npx wrangler kv namespace create CHAT_KV`, then paste the id it prints into the
   `[[kv_namespaces]]` block in `wrangler.toml` (uncomment it). Defaults: 40 replies per visitor per day, 2,000 for the
   whole site; over that, the phone falls back to its scripted replies.
4. Set `ALLOWED_ORIGIN` in `wrangler.toml` to your site's address, then `npx wrangler deploy`.
5. Copy the worker's URL (like `https://paul-phone-chat.<you>.workers.dev`) into `CHAT_ENDPOINT` near the top of the
   Messages section in `../desk.js`.

## Cost

About 0.03¢ per reply on Haiku 5.5. A busy month of 1,000 visitors is roughly $0.50. To give AI Paul the stronger
Claude Opus 5.5 (about 1.5¢ per reply), set `paul: 'claude-opus-5-5'` in `MODELS` at the top of `worker.js`.
