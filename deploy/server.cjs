// Serves the portfolio on the Raspberry Pi (pm2 entry "paulcodes") and keeps it up to date with GitHub.
// No dependencies. PORT (default 4002) is where the Cloudflare tunnel sends paulcodes.org.
// Every UPDATE_MS (default 60s) it runs `git pull --ff-only`; files are read from disk on each request, so new content
// is live at once. If this file itself changed, it exits and pm2 starts the new version.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), {execFile} = require('child_process');
const ROOT = path.resolve(__dirname, '..'), PORT = +(process.env.PORT || 4002), EVERY = +(process.env.UPDATE_MS || 60000);
const TYPES = {html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8',
  json: 'application/json', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', ico: 'image/x-icon', mp4: 'video/mp4', pdf: 'application/pdf'};
const PRIVATE = ['deploy', 'chat-worker', 'README.md'];               // in the repository, not part of the site

function fileFor(url) {
  let p; try { p = decodeURIComponent(url.split(/[?#]/)[0]); } catch { return null; }
  const parts = p.split(/[\\/]+/).filter(Boolean);
  if (p.includes('\0') || parts.some(s => s.startsWith('.')) || PRIVATE.includes(parts[0])) return null;   // no .git, no ../
  const f = path.join(ROOT, ...(parts.length ? parts : ['index.html']));
  return TYPES[path.extname(f).slice(1).toLowerCase()] ? f : null;    // only the kinds of file the site uses
}

http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, {Allow: 'GET, HEAD'}); return res.end(); }
  const f = fileFor(req.url), missing = () => { res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'}); res.end('Not found'); };
  if (!f) return missing();
  fs.stat(f, (err, st) => {
    if (err || !st.isFile()) return missing();
    const etag = `"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"`;
    const head = {'Content-Type': TYPES[path.extname(f).slice(1).toLowerCase()], 'Cache-Control': 'no-cache', ETag: etag, 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff'};
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, head); return res.end(); }
    let start = 0, end = st.size - 1, code = 200;
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');    // iPhones only play video from servers that do ranges
    if (m && (m[1] || m[2])) {
      if (m[1]) { start = +m[1]; if (m[2]) end = Math.min(end, +m[2]); } else start = Math.max(0, st.size - +m[2]);
      if (start > end) { res.writeHead(416, {'Content-Range': `bytes */${st.size}`}); return res.end(); }
      code = 206; head['Content-Range'] = `bytes ${start}-${end}/${st.size}`;
    }
    head['Content-Length'] = st.size ? end - start + 1 : 0;
    res.writeHead(code, head);
    if (req.method === 'HEAD' || !st.size) return res.end();
    const s = fs.createReadStream(f, {start, end});
    s.on('error', () => res.destroy()); res.on('close', () => s.destroy()); s.pipe(res);
  });
}).listen(PORT, '127.0.0.1', () => console.log(`paulcodes.org on http://localhost:${PORT}`));

const git = (...a) => new Promise((ok, no) => execFile('git', a, {cwd: ROOT, timeout: 50000, env: {...process.env, GIT_TERMINAL_PROMPT: '0'}}, (e, out, err) => e ? no(new Error((err || e.message).trim())) : ok(out.trim())));
const own = () => fs.readFileSync(__filename, 'utf8'), started = own();
let last = '';
async function update() {
  try {
    const before = await git('rev-parse', 'HEAD'); await git('pull', '--ff-only', '--quiet'); const after = await git('rev-parse', 'HEAD');
    if (before !== after) console.log(new Date().toISOString(), 'updated to', await git('log', '-1', '--format=%h %s'));
    last = '';
    if (own() !== started) { console.log('server changed, restarting'); process.exit(0); }
  } catch (e) { if (e.message !== last) console.error(new Date().toISOString(), 'update failed (site stays up):', last = e.message); }
  setTimeout(update, EVERY);
}
update();
