# paulcodes.org

![The desk, with the portfolio's desktop on the monitor](og.jpg)

Paul Annan's portfolio: sit at the desk, use the computer, pick up the phone. Short on time? See the [quick view](https://paulcodes.org/quick.html).

This is a public copy of the code. The live site is https://paulcodes.org.

Plain HTML, CSS and JavaScript, no build step. Every push to the main repository updates the site, served from a Raspberry Pi by `deploy/server.cjs` (pm2 entry `paulcodes`, port 4002, checks GitHub every minute), and the copy on Cloudflare Pages.

- `index.html`, `desk.js`, `desk.css`: the room and the phone
- `pc.js`, `pc.css`: the computer (projects, résumé, mail, terminal)
- `vscode.js`: the second monitor, showing this site's own source
- `quick.html`: everything on one plain page
- `contact.js`: sends the contact forms to Paul through `deploy/contact-worker/` (Cloudflare Worker)
- `chat-personas.mjs`: who answers in Messages
- `chat-worker/`: optional Cloudflare Worker that lets Claude answer texts (see its README)

Run locally: any static server in this folder, e.g. `npx serve .`
