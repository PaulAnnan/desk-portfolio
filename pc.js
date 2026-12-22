(() => {
'use strict';
// The computer on the desk: a Windows 11-style desktop. Icons (single click selects, double click opens),
// windows with the usual caption buttons, a centred taskbar, Start menu and system tray.
// The wallpaper and the Start glyph are original look-alikes, not Microsoft's artwork.
const $ = (s, r = document) => r.querySelector(s);
const pc = $('#pc'), layer = $('#windows'), startMenu = $('#start-menu'), startBtn = $('#tb-start');
// the desktop lives on the monitor (desk.js sizes and warps #pc); sizes here are the desktop's own pixels
const PW = () => pc.offsetWidth || innerWidth, PH = () => pc.offsetHeight || innerHeight;
const TB = () => 48 * (pc.classList.contains('full') ? 1 : parseFloat(pc.style.getPropertyValue('--c')) || 1);   // taskbar height

/* ---------- icons (simple Fluent-style drawings) ---------- */
const ICON = {
  browser: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="#208cef"/><path d="M4 24h40M24 4c-14 9-14 31 0 40 14-9 14-31 0-40ZM8 12q16 8 32 0M8 36q16-8 32 0" fill="none" stroke="#bcfaff" stroke-width="3"/></svg>',
  notes: '<svg viewBox="0 0 48 48"><path fill="#ffe38a" d="M5 5h38v27L32 43H5z"/><path fill="#eaa52b" d="M5 5h38v9H5zM32 43V32h11z"/><path stroke="#8a6525" stroke-width="2" d="M12 21h24M12 28h17"/></svg>',
  calc: '<svg viewBox="0 0 48 48"><rect x="6" y="2" width="36" height="44" rx="6" fill="#7185a3"/><path fill="#e1f6ff" d="M11 8h26v9H11z"/><path stroke="white" stroke-width="5" stroke-dasharray="5 5" d="M11 25h26M11 35h16"/><path stroke="#ffbc50" stroke-width="6" d="M34 31v9"/></svg>',
  folder: `<svg viewBox="0 0 48 48"><path d="M4 12a4 4 0 0 1 4-4h11l4 4h17a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#e8a82e"/><path d="M4 18a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#ffc94d"/></svg>`,
  user: `<svg viewBox="0 0 48 48"><rect x="6" y="6" width="36" height="36" rx="6" fill="#2d7fd3"/><circle cx="24" cy="20" r="7" fill="#fff"/><path d="M12 38c1.5-7 6.5-10 12-10s10.5 3 12 10" fill="#fff"/></svg>`,
  notepad: `<svg viewBox="0 0 48 48"><rect x="9" y="5" width="30" height="38" rx="4" fill="#f3f3f3"/><rect x="9" y="5" width="30" height="8" rx="4" fill="#2d7fd3"/><path d="M15 20h18M15 26h18M15 32h12" stroke="#9a9a9a" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  terminal: `<svg viewBox="0 0 48 48"><rect x="4" y="8" width="40" height="32" rx="5" fill="#2b2b2b" stroke="#5a5a5a"/><path d="m12 18 7 6-7 6" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 31h12" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  mail: `<svg viewBox="0 0 48 48"><rect x="4" y="10" width="40" height="28" rx="5" fill="#0f6cbd"/><path d="m6 14 18 13 18-13" stroke="#9fd4ff" stroke-width="2.6" fill="none" stroke-linejoin="round"/></svg>`,
  pdf: `<svg viewBox="0 0 48 48"><path d="M11 4h18l10 10v28a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#f3f3f3"/><path d="M29 4v10h10" fill="#cfcfcf"/><rect x="5" y="24" width="26" height="12" rx="2" fill="#d13438"/><text x="18" y="33" font-size="8" font-family="Segoe UI,Arial" font-weight="700" fill="#fff" text-anchor="middle">PDF</text></svg>`,
  bin: `<svg viewBox="0 0 48 48"><path d="M13 14h22l-2 28H15z" fill="#cfe6ff" stroke="#8ab8e6"/><path d="M10 12h28" stroke="#8ab8e6" stroke-width="3" stroke-linecap="round"/><path d="M20 20v16M24 20v16M28 20v16" stroke="#8ab8e6" stroke-width="1.6"/></svg>`,
  gear: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17" fill="#5a5a5a"/><circle cx="24" cy="24" r="12" fill="#8a8a8a"/><circle cx="24" cy="24" r="5" fill="#3b3b3b"/>${[0,45,90,135,180,225,270,315].map(a => `<rect x="21.5" y="3" width="5" height="8" rx="1.5" fill="#5a5a5a" transform="rotate(${a} 24 24)"/>`).join('')}</svg>`,
  code: `<svg viewBox="0 0 48 48"><rect x="4" y="6" width="40" height="36" rx="6" fill="#1f1f1f" stroke="#4a4a4a"/><path d="m18 17-7 7 7 7M30 17l7 7-7 7" stroke="#4cc2ff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  start: `<svg viewBox="0 0 24 24"><defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ad1ff"/><stop offset="1" stop-color="#0a6fd8"/></linearGradient></defs><rect x="2" y="2" width="9.4" height="9.4" rx="1.2" fill="url(#sg)"/><rect x="12.6" y="2" width="9.4" height="9.4" rx="1.2" fill="url(#sg)"/><rect x="2" y="12.6" width="9.4" height="9.4" rx="1.2" fill="url(#sg)"/><rect x="12.6" y="12.6" width="9.4" height="9.4" rx="1.2" fill="url(#sg)"/></svg>`,
  search: `<svg viewBox="0 0 16 16"><circle cx="6.5" cy="6.5" r="4.8" stroke="currentColor" fill="none" stroke-width="1.4"/><path d="m10.2 10.2 4.3 4.3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  cloud: `<svg viewBox="0 0 32 32"><circle cx="12" cy="12" r="6" fill="#ffc83d"/><path d="M10 26h14a5 5 0 0 0 0-10 7 7 0 0 0-13 2 4 4 0 0 0-1 8z" fill="#e6eef7"/></svg>`,
};

/* ---------- your projects: edit this list ---------- */
// Each project: name, year, role, a one-liner, the story (challenge / built / result), stack, links, and a cover.
// cover: the top of the site (projects/x.webp); full: the whole page, which scrolls slowly inside a browser frame.
const PROJECTS = [
  {thumb: 'projects/followbase-thumb.webp', name: 'Followbase', year: '2026', role: 'Design & development', line: 'A subscription web app that shows Instagram users who unfollowed them, who doesn’t follow back, and how their audience grows.',
   challenge: 'Instagram hides who unfollowed you. People wanted a clear, private view of their audience without digging through lists by hand.',
   built: 'A dark, product-led landing page with a live activity feed, an "up and running in 2 minutes" onboarding, a single $10/month plan with a 3-day free trial, and a member dashboard. Behind it, a Node.js/Express API on DynamoDB, Stripe subscriptions and web push alerts.',
   result: 'Live at followbase.app: unfollower tracking, push alerts, an anonymous story viewer and growth analytics, used by Montréal creators.',
   deep: [
     ['How it works', 'A Node.js/Express server syncs each account’s follower list into DynamoDB, compares it with the last saved list, writes the differences to an activity feed and sends a web push alert. Stripe handles checkout, trials and cancellations. It runs on a Raspberry Pi and deploys on every push to GitHub.'],
     ['The hard part', 'A follower count can lie. If one person leaves and another joins, the number doesn’t move, so checking the count alone misses the unfollow. Comparing full lists every time is slow, so the app watches the count and also schedules a full comparison at intervals. If a list fails to load, the last good copy is kept, so a bad response never shows up as a wave of unfollows.'],
     ['Payments that stay right', 'Webhooks can arrive late or not at all. Stripe events are signature-checked, stale subscription records are re-checked with Stripe, and if Stripe is down the last known status is used, so paying members aren’t locked out.'],
     ['What I’d do differently', 'It started as one Express file and grew with the product. Starting again, I’d split it into modules and add automated tests from the first week.'],
   ],
   stack: ['Node.js', 'Express', 'DynamoDB', 'Stripe', 'Web Push', 'Puppeteer', 'JavaScript', 'GitHub Actions', 'Raspberry Pi'], live: 'https://followbase.app/', code: '',
   cover: 'projects/followbase.webp', full: 'projects/followbase-full.webp', tint: ['#a77bff', '#ff5a6a']},
  {thumb: 'projects/kenfack-thumb.webp', name: 'Claude Kenfack', tag: 'Concept', year: '2026', role: 'Design & development', line: 'A cinematic website for a Montréal real estate broker: one long scroll story, from the first house to financial freedom.',
   challenge: 'Real estate sites all look the same: listings in a grid. The broker’s message is about building wealth property after property, so the site had to tell that story, not just list houses.',
   built: 'A scroll-driven film in French: the house is built step by step, the door opens, the camera flies out over Québec to a map of his 37 cities and sales, then listings, testimonials, a free home evaluation and mortgage and welcome-tax calculators, with a chat assistant.',
   result: 'Finished and online as a demo. The broker decided not to launch it in the end, so it lives here as a concept piece.',
   stack: ['HTML', 'CSS', 'JavaScript', 'Lenis smooth scroll', 'Video', 'Cloudflare Workers'], live: 'https://kenfack.paulcodes.org/', code: '',
   clip: 'projects/kenfack.mp4', tint: ['#c9a46a', '#1a140e']},
  {thumb: 'projects/odile-thumb.webp', name: 'Odile Beauté', year: '2025', role: 'Design & development', line: 'The website of an Afro-Caribbean beauty salon in Montréal: hair, nails, lashes, skincare and wigs, with online booking.',
   challenge: 'The salon needed a site that felt as warm as the place itself and let clients book without calling: services, prices, a boutique and real reviews in one place.',
   built: 'A bilingual-feel, French-first site with a warm editorial look: service cards, a gallery, a boutique of 100+ products, and a booking flow with real-time availability, confirmation and reminders. I also built the Node.js server behind it: customer and staff accounts, an admin area, PayPal orders and automatic reminder emails.',
   result: 'Live at odilebeaute.com: clients browse services, shop products and book a time slot online.',
   stack: ['Node.js', 'MongoDB', 'PayPal', 'Google & Apple sign-in', 'Web Push', 'JavaScript', 'HTML/CSS'], live: 'https://odilebeaute.com/', code: '',
   cover: 'projects/odile.webp', full: 'projects/odile-full.webp', tint: ['#f2b46d', '#0f4f4a']},
  {thumb: 'projects/blesskuts-thumb.webp', name: 'BlessKuts', year: '2024', role: 'Design & development', line: 'A bold site for a barbershop in Lachine, Montréal. Fresh cuts. Good vibes.',
   challenge: 'A neighbourhood barbershop that lives on word of mouth needed a place to show its work, its prices and its hours, and to turn visitors into bookings.',
   built: 'A dark red, high-energy one-pager: featured haircuts, a services grid with prices, opening hours, Google reviews, the shop gallery and a one-tap "Call to book".',
   result: 'Live at blesskuts.cc: walk-ins and calls straight from the site, with the shop’s cuts front and centre.',
   stack: ['JavaScript', 'HTML', 'CSS', 'Node.js', 'Express'], live: 'https://blesskuts.cc/', code: '',
   cover: 'projects/blesskuts.webp', full: 'projects/blesskuts-full.webp', tint: ['#e2312f', '#1a0a0a']},
  // internships: team projects at a company, where I contributed one part (not sites I made on my own)
  {thumb: 'projects/pickart-thumb.webp', name: 'PickArt · L’Original', tag: 'Internship', intern: true, year: '2026', role: 'Internship · front-end', line: 'A free art quiz on L’Original Gallery’s website: 52 swipes, about 3 minutes, and visitors get matched with living artists and original works that fit their taste.',
   challenge: 'Browsing a gallery of hundreds of artists is overwhelming. The gallery wanted a playful way for visitors to discover what they like and land on the right works.',
   built: 'During my internship I was part of the team that built PickArt. I contributed to the swipe experience: the card deck you drag right to like or left to pass, the progress through the quiz, the filters by format and the personal curation.',
   result: 'Live on loriginal.org. I learned how a product team ships a feature together on a real Next.js codebase.',
   stack: ['Next.js', 'React', 'Swipe gestures', 'Teamwork'], live: 'https://www.loriginal.org/en/pickart?format=mural', code: '',
   clip: 'projects/pickart.mp4', tint: ['#f0e6d8', '#1b1b1b']},
  {thumb: 'projects/interact-thumb.webp', name: 'Interact Health PRO', tag: 'Internship', intern: true, year: '2025', role: 'Internship · database & automation', line: 'A Toronto & GTA network of pain management, rehab and personal injury medical assessment clinics.',
   challenge: 'Behind a large site of services, assessments and locations, the team needed its data and day-to-day workflows to stay organized and run without manual busywork.',
   built: 'During my internship I worked behind the scenes, on their database and automation system: structuring and maintaining the data, and automating repetitive tasks so the team spends less time on admin. I didn’t build the website itself.',
   result: 'Hands-on experience with a production system in healthcare, where data has to be accurate and processes reliable.',
   stack: ['SQL Server', 'C#/.NET', 'Entity Framework', 'Automation'], live: 'https://interacthealthpro.com/personal-injury-medical-consultations-assessments', code: '',
   full: 'projects/interact-full.webp', tint: ['#2bb3c0', '#0b3b4a']},
];
const CV = 'resume/Paul_Annan_CV.pdf';

/* ---------- contact: a mail app that writes to Paul (contact.js delivers it; if that fails, the visitor's own email app opens) ---------- */
const EMAIL = 'annanpaul@icloud.com', LINKEDIN = 'https://www.linkedin.com/in/paul-annan-2a33a120b/', SITE = 'https://paulcodes.org/';
const TOPICS = [
  ['Job opportunity', 'Hi Paul,\n\nI came across your portfolio and I’d like to talk about a role on our team: '],
  ['Freelance project', 'Hi Paul,\n\nI have a project I’d like your help with. Here’s a quick overview: '],
  ['Just saying hi', 'Hi Paul,\n\nI was looking through your portfolio and wanted to say '],
];
const INBOX = [
  {id: 'work', subj: 'Open to work', prev: 'Developer roles in Montreal or remote', time: 'Pinned', body: () => `
    <p>Hi, thanks for stopping by!</p>
    <p>I’m open to <b>software developer roles in Montreal or remote</b>: full-stack, front-end or database work. I’ve done internships at Galerie d’art L’Original (React, TypeScript) and Interact Health PRO (SQL Server, C#/.NET), and I like owning a feature from start to finish.</p>
    <p>If you’re hiring, or just want to chat, hit <b>New mail</b> and write me a line.</p><p>— Paul</p>`},
  {id: 'links', subj: 'Where to find me', prev: 'LinkedIn, website and CV', time: 'Today', body: () => `
    <p>Everything in one place:</p>
    <div class="mail-links">
      <a href="${LINKEDIN}" target="_blank" rel="noopener"><i style="--c:#0a66c2">in</i><span>LinkedIn<small>paul-annan</small></span></a>
      <a href="${SITE}" target="_blank" rel="noopener"><i style="--c:#3d8bfd">◎</i><span>Website<small>paulcodes.org</small></span></a>
      <a href="${CV}" target="_blank" rel="noopener"><i style="--c:#e8a33d">▤</i><span>CV (PDF)<small>Paul_Annan_CV.pdf</small></span></a>
    </div>`},
  {id: 'email', subj: 'My email address', prev: EMAIL, time: 'Today', body: () => `
    <p>Prefer your own email app? Here’s my address:</p>
    <div class="mail-copy"><code>${EMAIL}</code><button class="copy" data-copy="${EMAIL}">Copy</button></div>`},
];
const SENT_KEY = 'paul-portfolio-sent';
const loadSent = () => { try { return JSON.parse(localStorage.getItem(SENT_KEY)) || []; } catch { return []; } };
const mailtoHref = (subj, body) => `mailto:${EMAIL}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
function copyText(btn) {
  const done = () => { btn.textContent = 'Copied ✓'; setTimeout(() => btn.textContent = 'Copy', 1600); };
  navigator.clipboard?.writeText(btn.dataset.copy).then(done, () => { prompt('Copy my email:', btn.dataset.copy); });
}
function initMail(el) {
  const main = el.querySelector('.mail-main'), sentN = el.querySelector('.sent-n');
  let sent = loadSent(), draft = {name: '', from: '', subj: '', body: ''};
  const setCount = () => sentN.textContent = sent.length || '';
  const mark = v => el.querySelectorAll('aside [data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v));
  const list = (items, empty) => items.length ? `<ul class="mail-list">${items.map((m, i) => `
      <li><button data-open="${i}"><b>${esc(m.who || 'Paul Annan')}</b><span>${esc(m.time)}</span><em>${esc(m.subj)}</em><small>${esc(m.prev)}</small></button></li>`).join('')}</ul>`
    : `<p class="mail-empty">${empty}</p>`;
  function show(view, i) {
    mark(view === 'read' ? 'inbox' : view === 'readsent' ? 'sent' : view);
    if (view === 'inbox') main.innerHTML = `<h3>Inbox</h3>${list(INBOX)}`;
    else if (view === 'sent') main.innerHTML = `<h3>Sent</h3>${list(sent.map(m => ({...m, who: 'To: Paul Annan', prev: m.body.slice(0, 80)})), 'Nothing sent yet. Try <b>New mail</b>.')}`;
    else if (view === 'read') {
      const m = INBOX[i];
      main.innerHTML = `<button class="back" data-view="inbox">‹ Inbox</button><h3>${esc(m.subj)}</h3>
        <div class="from"><span class="av">PA</span><div>Paul Annan<small>${EMAIL}</small></div></div><div class="msg">${m.body()}</div>`;
    } else if (view === 'readsent') {
      const m = sent[i];
      main.innerHTML = `<button class="back" data-view="sent">‹ Sent</button><h3>${esc(m.subj)}</h3>
        <div class="from"><span class="av you">${esc((m.name || '?')[0].toUpperCase())}</span><div>${esc(m.name)}<small>to Paul Annan · ${esc(m.time)}</small></div></div>
        <div class="msg"><p class="pre">${esc(m.body)}</p>
        <p class="mail-note">${m.ok ? 'Delivered to my inbox. I’ll reply by email. You can also write to me directly:' : `This couldn’t be sent from here, so it opened in your email app: press send there. If it didn’t open, <a href="${esc(mailtoHref(m.subj, m.full))}">try again</a> or copy my address:`}
          <button class="copy" data-copy="${EMAIL}">Copy</button></p></div>`;
    } else {
      main.innerHTML = `<form class="compose" novalidate>
        <div class="row"><label>To</label><span class="to"><span class="av">PA</span>Paul Annan &lt;${EMAIL}&gt;</span></div>
        <div class="row"><label for="m-name">Name</label><input id="m-name" name="name" autocomplete="name" placeholder="Your name"></div>
        <div class="row"><label for="m-from">Email</label><input id="m-from" name="from" type="email" autocomplete="email" placeholder="you@example.com"></div>
        <div class="row"><label for="m-subj">Subject</label><input id="m-subj" name="subj" placeholder="What’s it about?"></div>
        <div class="chips">${TOPICS.map((t, k) => `<button type="button" data-topic="${k}">${t[0]}</button>`).join('')}</div>
        <textarea name="body" placeholder="Write your message…"></textarea>
        <div class="send-row"><span class="err" aria-live="polite"></span><button class="send" type="submit">Send ➤</button></div>
        <div class="sending" hidden><i></i><span>Sending… this can take a few seconds</span></div>
      </form>`;
      const f = main.querySelector('form'), fld = k => f.elements.namedItem(k);
      for (const k in draft) fld(k).value = draft[k];
      f.addEventListener('input', () => { for (const k in draft) draft[k] = fld(k).value; });
      f.querySelector('.chips').addEventListener('click', e => {
        const b = e.target.closest('[data-topic]'); if (!b) return;
        const [s, t] = TOPICS[b.dataset.topic];
        fld('subj').value = s; if (!fld('body').value.trim() || TOPICS.some(x => x[1] === fld('body').value)) fld('body').value = t;
        f.querySelectorAll('.chips button').forEach(n => n.classList.toggle('on', n === b));
        f.dispatchEvent(new Event('input')); fld('body').focus(); fld('body').setSelectionRange(1e4, 1e4);
      });
      f.addEventListener('submit', e => {
        e.preventDefault();
        const name = fld('name').value.trim(), from = fld('from').value.trim(), subj = fld('subj').value.trim() || 'Hello from your portfolio', body = fld('body').value.trim();
        const err = !name ? 'Add your name.' : !/^\S+@\S+\.\S+$/.test(from) ? 'Add a valid email so I can reply.' : !body ? 'Write a message first.' : '';
        f.querySelector('.err').textContent = err; if (err) return;
        const full = `${body}\n\n— ${name}\n${from}`;
        f.querySelector('.sending').hidden = false; f.querySelector('.send').disabled = true;
        const wait = new Promise(r => setTimeout(r, 900));
        sendToPaul({name, from, subj, body}).then(() => true, () => false).then(async ok => {
          await wait;
          if (!ok) location.href = mailtoHref(subj, full);      // not delivered: open their own email app instead
          sent.unshift({name, subj, body, full, ok, time: new Date().toLocaleString([], {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'})});
          try { localStorage.setItem(SENT_KEY, JSON.stringify(sent.slice(0, 20))); } catch {}
          draft = {name, from, subj: '', body: ''}; setCount(); if (f.isConnected) show('readsent', 0);
        });
      });
      setTimeout(() => fld(draft.name ? 'subj' : 'name').focus({preventScroll: true}), 0);
    }
  }
  el.addEventListener('click', e => {
    const v = e.target.closest('[data-view]'); if (v) { show(v.dataset.view); return; }
    const o = e.target.closest('[data-open]'); if (o) { show(main.querySelector('.mail-list') && el.querySelector('[data-view="sent"].on') ? 'readsent' : 'read', +o.dataset.open); return; }
    const c = e.target.closest('.copy'); if (c) copyText(c);
  });
  setCount(); show('compose');
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const host = u => { try { return new URL(u).host; } catch { return ''; } };
const cover = (p, cls = '') => (p.full || p.clip)
  // the live site in a browser frame: the whole page scrolling slowly (full), or a screen recording of it in use (clip)
  ? `<div class="cov site ${cls}"><div class="site-bar"><i></i><i></i><i></i><span>${esc(host(p.live))}</span></div><div class="site-shot${p.clip ? ' rec' : ''}">${p.clip
      ? `<video src="${esc(p.clip)}" muted loop autoplay playsinline></video>`
      : `<img src="${esc(p.full)}" alt="${esc(p.name)} website">`}</div></div>`
  : p.cover
  ? (/\.(mp4|webm)$/i.test(p.cover) ? `<video class="cov ${cls}" src="${esc(p.cover)}" muted loop autoplay playsinline></video>` : `<img class="cov ${cls}" src="${esc(p.cover)}" alt="">`)
  : `<div class="cov ph ${cls}" style="--a:${p.tint[0]};--b:${p.tint[1]}"><span>${esc(p.name)}</span><small>screenshot or screen recording goes here</small></div>`;

/* ---------- apps (what each icon opens) ---------- */
const APPS = {
  browser: {title:'Browser', icon:'browser', label:'Browser', w:920, h:620, max:true, html:browserHome, init:initWeb},
  notes: {title:'Notes', icon:'notes', label:'Notes', w:440, h:390, html:()=>`<div class="memo"><textarea aria-label="Notes" placeholder="Write a note…" spellcheck="true"></textarea><footer></footer></div>`, init:initNotes},
  calc: {title:'Calculator', icon:'calc', label:'Calculator', w:310, h:400, html:()=>`<div class="calc"><output>0</output>${'C ± % ÷ 7 8 9 × 4 5 6 − 1 2 3 + ⌫ 0 . ='.split(' ').map(k=>'<button>'+k+'</button>').join('')}</div>`, init:initCalc},
  about: {title: 'About Paul', icon: 'user', label: 'About me', w: 760, h: 560, html: () => `
    <div class="aboutme">
      <header class="am-head">
        <img src="linkedin/pfp.webp" alt="Paul Annan" class="am-pfp">
        <div><h2>Paul Annan</h2><p>Software developer · Montréal, QC</p>
          <span class="am-status"><i></i>Open to developer roles, in Montréal or remote</span></div>
      </header>
      <section class="am-bio">
        <p>Hi, I’m Paul. I build software that people actually use: websites for real local businesses (a beauty salon, a barbershop), my own subscription product, <b>Followbase</b>, and features for the teams I’ve interned with.</p>
        <p>I work across the stack, from React and TypeScript on the front to C#/.NET, Node.js and SQL behind it, and I like owning a feature from the first sketch to the deploy. Give me a new language or framework and I’ll pick it up fast.</p>
      </section>
      <div class="am-cols">
        <section><h4>Right now</h4><ul class="am-now">
          <li><b>🎨</b><span>Full-stack intern at <b>Galerie d’art L’Original</b><small>React · TypeScript · Tailwind</small></span></li>
          <li><b>📈</b><span>Growing <b>Followbase</b>, my own app<small>followbase.app</small></span></li>
          <li><b>🔎</b><span>Looking for my <b>first full-time developer role</b><small>maybe on your team?</small></span></li></ul></section>
        <section><h4>How I got here</h4><ol class="am-path">${[
          ['2023', 'Started the Programmer Analyst diploma at CDI College'],
          ['2024', 'Built BlessKuts, the website of a Montréal barbershop'],
          ['2025', 'Database developer intern at Interact Health PRO (SQL Server, C#/.NET)'],
          ['2025', 'Built Odile Beauté: online booking and a 100+ product boutique'],
          ['2025', 'Finished at CDI College, joined L’Original as a full-stack intern'],
          ['2026', 'Launched Followbase and helped ship PickArt at L’Original']]
          .map(([y, t]) => `<li><time>${y}</time><span>${t}</span></li>`).join('')}</ol></section>
      </div>
      <footer class="am-cta"><button data-open="projects">See my projects</button><button data-open="resume">Résumé</button><button data-open="skills">Skills (try the terminal)</button><button data-open="contact" class="pri">Say hi</button></footer>
    </div>`, init: el => el.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) open(b.dataset.open); })},
  projects: {title: 'Projects', icon: 'folder', label: 'Projects', max: true, w: 900, h: 560, html: () => `
    <div class="showcase">
      <section class="sc-list">
        <header class="sc-head"><span>Selected work</span><span>${String(PROJECTS.length).padStart(2, '0')} projects</span></header>
        <ol>${PROJECTS.map((p, i) => `
          <li><button class="sc-row" data-i="${i}">
            <span class="sc-n">${String(i + 1).padStart(2, '0')}</span>
            <span class="sc-name">${esc(p.name)}${p.tag ? `<em class="sc-tag">${esc(p.tag)}</em>` : ''}</span>
            <span class="sc-meta">${esc(p.role)}${p.year ? `<span class="sc-y">${esc(p.year)}</span>` : ''}</span>
          </button></li>`).join('')}</ol>
        <div class="sc-peek" aria-hidden="true"></div>
        <footer class="sc-hint">Hover to preview · click to open · ↑ ↓ Enter · Esc to go back</footer>
      </section>
      <section class="sc-case" hidden></section>
    </div>`, init: initShowcase},
  skills: {title: 'Windows PowerShell', icon: 'terminal', label: 'Skills', w: 760, h: 480, html: () => `
    <div class="terminal term"><div class="t-out"></div><form class="t-line"><span class="p">PS C:\\Users\\Paul&gt;</span><input aria-label="PowerShell command" autocomplete="off" spellcheck="false"></form></div>`, init: initTerm},
  contact: {title: 'Mail', icon: 'mail', label: 'Contact', w: 860, h: 560, html: () => `
    <div class="mail">
      <aside>
        <button class="new" data-view="compose">✎ New mail</button>
        <button class="fold" data-view="inbox">Inbox <b>${INBOX.length}</b></button>
        <button class="fold" data-view="sent">Sent <b class="sent-n"></b></button>
        <div class="status"><i></i>Available for work<small>Usually replies within a day</small></div>
      </aside>
      <article class="mail-main"></article>
    </div>`, init: initMail},
  resume: {title: 'Paul_Annan_CV.pdf', icon: 'pdf', label: 'Résumé', w: 760, h: 620, html: () => `
    <div class="doc">
      <div class="doc-bar"><span>Paul_Annan_CV.pdf · 1 page</span>
        <a href="${CV}" target="_blank" rel="noopener">Open PDF ↗</a><a href="${CV}" download>Download</a></div>
      <div class="page cv">
        <h2>Paul Annan</h2><p class="cv-role">Software Developer</p>
        <p class="cv-contact">Montreal, QC · (514) 570-9548 · <a href="mailto:annanpaul@icloud.com">annanpaul@icloud.com</a> ·
          <a href="https://www.linkedin.com/in/paul-annan-2a33a120b/" target="_blank" rel="noopener">LinkedIn</a> ·
          <a href="https://paulcodes.org/" target="_blank" rel="noopener">paulcodes.org</a></p>
        <h4>Professional summary</h4>
        <p>Software developer with internship experience spanning full-stack web development, database engineering, and production application delivery. Comfortable across the stack — from React/TypeScript frontends to .NET and Node.js backends to SQL Server, MySQL, and NoSQL (DynamoDB) data layers. Has shipped real, in-use systems for healthcare, retail, and arts organizations, and builds automation tools that solve concrete business problems. Quick to pick up new languages and frameworks, and comfortable owning a feature end to end.</p>
        <h4>Technical skills</h4>
        <dl>${[['Languages', 'JavaScript, TypeScript, C#, Python, Java, PHP, Kotlin, SQL'], ['Frontend', 'React, TypeScript, Tailwind CSS, HTML, CSS, Bootstrap'],
          ['Mobile', 'React Native, Kotlin (Android), Cross-Platform App Development'], ['Backend', 'Node.js, .NET, REST APIs, Entity Framework'],
          ['Databases', 'SQL Server, MySQL, MongoDB, DynamoDB'], ['Tools / Cloud', 'AWS basics, Git/GitHub, Puppeteer automation, API integration, Agile/Scrum workflows']]
          .map(([a, b]) => `<div><dt>${a}:</dt> <dd>${b}</dd></div>`).join('')}</dl>
        <h4>Professional experience</h4>
        ${[['Galerie d’art L’Original', 'Full-Stack Developer Intern', '2025 – Present', [
            'Developing the gallery’s public-facing website using React, TypeScript, and Tailwind CSS, translating design requirements into responsive, accessible components.',
            'Building and integrating reusable frontend components to support a French-language marketing site, including landing pages for the gallery’s professional artist training program.',
            'Collaborating directly with gallery stakeholders to scope features and iterate on design and content presentation.']],
          ['Interact Health PRO', 'Database Developer Intern', '2025', [
            'Designed and optimized SQL Server database tables and relationships for production healthcare systems.',
            'Developed and debugged backend features using C#/.NET and Entity Framework migrations.',
            'Collaborated via GitHub workflows, contributing to database and backend improvements in a team setting.']]]
          .map(([o, r, d, b]) => `<div class="cv-item"><b>${o}</b> — <i>${r}</i><span>${d}</span></div><ul>${b.map(x => `<li>${x}</li>`).join('')}</ul>`).join('')}
        <h4>Projects</h4>
        ${[['Web Automation &amp; Data Tracking Platform', 'Node.js, Puppeteer, DynamoDB, AWS', [
            'Built and deployed a production automation tool that captures dynamic web data, stores historical snapshots, and detects account-level changes in real time.',
            'Used Puppeteer for headless browser automation and DynamoDB for scalable, low-latency NoSQL storage and querying.',
            'Self-hosted the application with a CI/CD-style deploy workflow (Git-based deploys, process management, remote tunneling), gaining hands-on infrastructure and DevOps experience beyond typical coursework.']],
          ['Mobile App Development', 'React Native, Kotlin (Android)', [
            'Built cross-platform mobile applications using React Native with responsive UI components and navigation.',
            'Developed native Android applications using Kotlin, implementing Material Design principles and Android SDK features.']],
          ['Port-Cartier Library Management System', 'HTML, CSS, JavaScript, PHP, MySQL', [
            'Built a responsive library system managing members, employees, documents, and loans with authentication and database-driven workflows.']]]
          .map(([n, s, b]) => `<div class="cv-item"><b>${n}</b> — <small>${s}</small></div><ul>${b.map(x => `<li>${x}</li>`).join('')}</ul>`).join('')}
        <h4>Education</h4>
        <div class="cv-item"><b>Programmer Analyst Diploma</b> — CDI College<span>2023 – 2025</span></div>
      </div></div>`},
  settings: {title: 'Settings', icon: 'gear', label: 'Settings', w: 760, h: 480, html: () => `
    <div class="settings">
      <aside><div class="me"><img class="avatar" src="linkedin/pfp.webp" alt=""><div>Paul Annan<br><small style="color:#a8a8a8">annanpaul@icloud.com</small></div></div>
        ${['System', 'Bluetooth & devices', 'Personalization', 'Apps', 'Accounts'].map((n, i) => `<div class="it ${i ? '' : 'on'}">${n}</div>`).join('')}</aside>
      <main><h3>System › About</h3>
        ${[['Device name', 'PAUL-DESK'], ['Owner', 'Paul Annan · Montréal, QC'], ['Processor', 'Curiosity @ 4.2 GHz'], ['System type', 'Full-stack, 64-bit'], ['Main stack', 'React · TypeScript · Node.js · C#/.NET · SQL'], ['Trained at', 'CDI College · Programmer Analyst'], ['Running', 'Followbase · L’Original internship'], ['Status', 'Open to work ✅']].map(([a, b]) => `<div class="row"><span>${a}</span><span>${b}</span></div>`).join('')}
      </main>
    </div>`},
  code: {title: 'paul.js - Code', icon: 'code', label: 'Code', w: 720, h: 500, html: () => {
    const s = t => `<span class="p">'${t}'</span>`, k = t => `<span class="k">${t}</span>`, c = t => `<span class="d">${t}</span>`;
    return `<div class="terminal code-file">${c('// paul.js: the developer behind this desk')}

${k('const')} paul = {
  name: ${s('Paul Annan')},
  role: ${s('Software developer · full-stack')},
  basedIn: ${s('Montréal, QC')},
  education: ${s('Programmer Analyst diploma, CDI College (2023–2025)')},

  ${c('// where I’ve shipped')}
  experience: [
    { at: ${s('Galerie d’art L’Original')}, as: ${s('Full-stack intern')}, stack: [${s('React')}, ${s('TypeScript')}, ${s('Tailwind')}] },
    { at: ${s('Interact Health PRO')}, as: ${s('Database developer intern')}, stack: [${s('SQL Server')}, ${s('C#')}, ${s('.NET')}] },
  ],
  building: ${s('Followbase')},   ${c('// my own subscription app: followbase.app')}
  clients: [${s('Odile Beauté')}, ${s('BlessKuts')}],

  languages: [${['JavaScript', 'TypeScript', 'C#', 'Python', 'Java', 'PHP', 'Kotlin', 'SQL'].map(s).join(', ')}],
  ownsFeatures: ${k('true')},       ${c('// from the first sketch to the deploy')}
  openToWork: ${k('true')},
};

${k('export function')} hire(team) {
  ${k('return')} \`\${paul.name} joins \${team}. Email annanpaul@icloud.com\`;
}</div>`; }},
  bin: {title: 'Recycle Bin', icon: 'bin', label: 'Recycle Bin', w: 620, h: 380, html: () => `
    <div class="empty">${ICON.bin.replace('<svg', '<svg style="width:64px;height:64px;margin:0 auto"')}<div>This folder is empty.<br>Nothing gets thrown away here.</div></div>`},
};
const DESKTOP = ['bin', 'browser', 'about', 'projects', 'skills', 'contact', 'resume', 'code', 'settings', 'notes', 'calc'];
const PINNED = ['browser', 'projects', 'contact', 'about', 'skills', 'code'];


/* ---------- the Skills terminal: real commands about Paul ---------- */
const SKILLS = [
  ['Frontend', 'React, TypeScript, Tailwind CSS, HTML, CSS', 'L’Original internship · Odile Beauté · BlessKuts · Followbase'],
  ['Backend', 'Node.js, C#/.NET, Entity Framework, REST APIs', 'Interact Health PRO · automation & tracking platform'],
  ['Databases', 'SQL Server, MySQL, MongoDB, DynamoDB', 'Interact Health PRO · library system · tracking platform'],
  ['Mobile', 'React Native, Kotlin (Android)', 'cross-platform and native Android apps'],
  ['Automation', 'Puppeteer, API integration', 'web automation & data tracking platform'],
  ['Cloud / tools', 'AWS basics, Git/GitHub, Agile/Scrum', 'self-hosted deploys, team GitHub workflows'],
  ['Languages', 'JavaScript, TypeScript, C#, Python, Java, PHP, Kotlin, SQL', ''],
];
const pad = (t, n) => t + ' '.repeat(Math.max(1, n - t.length));
const CMDS = {
  help: () => `Commands you can try:
  <span class="k">whoami</span>           who owns this machine
  <span class="k">Get-Skills</span>       what I work with, and where I used it
  <span class="k">Get-Experience</span>   internships
  <span class="k">Get-Projects</span>     things I've built  (open one: <span class="k">Open-Project 2</span>)
  <span class="k">Get-Education</span>    school
  <span class="k">Get-Contact</span>      how to reach me
  <span class="k">Open-Resume</span>      open my CV
  <span class="k">Hire-Paul</span>        you know you want to
  <span class="k">cls</span> · <span class="k">exit</span>`,
  whoami: () => `paul-desk\\<b>paul.annan</b>
Software developer · full-stack · Montréal, QC
Open to developer roles, in Montréal or remote.`,
  'get-skills': () => `\n${pad('Area', 15)}${pad('Tools', 58)}Used in\n${pad('----', 15)}${pad('-----', 58)}-------\n` +
    SKILLS.map(([a, t, w]) => `<span class="k">${pad(a, 15)}</span>${pad(t, 58)}<span class="d">${w}</span>`).join('\n') + '\n',
  'get-experience': () => `
<span class="k">Galerie d’art L’Original</span>   Full-Stack Developer Intern   2025 – present
  React, TypeScript, Tailwind · the gallery's public website · PickArt, the art-matching quiz

<span class="k">Interact Health PRO</span>        Database Developer Intern     2025
  SQL Server tables and relationships · C#/.NET + Entity Framework · GitHub team workflow
`,
  'get-projects': () => '\n' + PROJECTS.map((p, i) => `  <span class="k">${i + 1}</span>  ${pad(p.name, 24)}<span class="d">${p.tag || 'Live'}${p.year ? ' · ' + p.year : ''}</span>  ${esc(p.line.split(':')[0].slice(0, 70))}`).join('\n') + '\n\nOpen one with  <span class="k">Open-Project &lt;number&gt;</span>\n',
  'get-education': () => `Programmer Analyst Diploma · CDI College · 2023 – 2025`,
  'get-contact': () => `Email     annanpaul@icloud.com
LinkedIn  linkedin.com/in/paul-annan-2a33a120b
Website   paulcodes.org`,
  'open-resume': () => { open('resume'); return 'Opening Paul_Annan_CV.pdf…'; },
  'hire-paul': () => { open('contact'); return '<span class="p">✔ Great choice.</span> Opening Mail so you can tell me about the role…'; },
  'open-project': n => { const i = +n - 1; if (!PROJECTS[i]) return `<span class="err">Open-Project: give a number from 1 to ${PROJECTS.length}.</span>`; open('projects'); setTimeout(() => wins.get('projects')?.el.querySelector(`.sc-row[data-i="${i}"]`)?.click(), 60); return `Opening ${esc(PROJECTS[i].name)}…`; },
  ls: () => `    Directory: C:\\Users\\Paul\n\nProjects/   Résumé.pdf   paul.js   About me   followbase/`,
  sudo: () => `<span class="err">Nice try. This isn't Linux, and you're not root on Paul's machine 😄</span>`,
};
CMDS.dir = CMDS.ls; CMDS.clear = CMDS.cls = null;
function initTerm(el) {
  const out = $('.t-out', el), form = $('.t-line', el), input = $('input', el), hist = []; let hi = 0;
  const print = html => { const d = document.createElement('div'); d.innerHTML = html; out.append(d); el.querySelector('.term').scrollTop = 1e6; };
  print(`<span class="d">Windows PowerShell · Paul's machine
Type <span class="k">help</span> to see what you can ask, or just try <span class="k">whoami</span>.</span>\n`);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const raw = input.value.trim(); input.value = '';
    print(`<span class="p">PS C:\\Users\\Paul&gt;</span> ${esc(raw)}`);
    if (!raw) return;
    hist.push(raw); hi = hist.length;
    const [cmd, ...args] = raw.split(/\s+/), key = cmd.toLowerCase();
    if (key === 'cls' || key === 'clear') { out.innerHTML = ''; return; }
    if (key === 'exit') { close('skills'); return; }
    const f = CMDS[key];
    print(f ? f(...args) + '\n' : `<span class="err">${esc(cmd)} : The term '${esc(cmd)}' is not recognized as a cmdlet on Paul's machine.\nType 'help' to see the commands.</span>\n`);
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' && hi > 0) { input.value = hist[--hi]; e.preventDefault(); }
    if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; e.preventDefault(); }
  });
  el.addEventListener('click', () => { if (!getSelection().toString()) input.focus({preventScroll: true}); });
  input.focus({preventScroll: true});
  setTimeout(() => { input.value = ''; print('<span class="p">PS C:\\Users\\Paul&gt;</span> whoami'); print(CMDS.whoami() + '\n'); }, 300);
}

/* ---------- browser ---------- */
function browserHome() {
  return '<div class="webdesk"><form><button type="button" title="Back">←</button><button type="button" title="Forward">→</button><button type="button" title="Reload">↻</button><button type="button" title="Home">⌂</button>' +
    '<input aria-label="Search or enter address" placeholder="Search Google or enter a URL" autocomplete="off" required><button>Go</button></form>' +
    '<section><h2>Quick links</h2><div>' + PROJECTS.map((p,i) =>
      '<button data-site="'+i+'"><img src="'+esc(p.thumb)+'" alt="">'+esc(p.name)+'</button>').join('') +
    '</div><p>Search opens in a new tab. Enter a website address to preview it here.</p></section>' +
    '<div class="webview" hidden><aside>Site won’t load? <a target="_blank" rel="noopener noreferrer">Open in new tab ↗</a></aside></div></div>';
}
function initWeb(el) {
  const root = $('.webdesk',el), field = $('input',root), home = $('section',root), view = $('.webview',root);
  const [back,forward,reload,start] = root.querySelectorAll('form button');
  const pages = [''];
  let index = 0;
  function render() {
    const url = pages[index];
    field.value = url;
    back.disabled = !index;
    forward.disabled = index === pages.length-1;
    home.hidden = !!url;
    view.hidden = !url;
    $('iframe',view)?.remove();
    if (!url) return field.focus({preventScroll:true});
    $('a',view).href = url;
    const frame = document.createElement('iframe');
    frame.title = 'Website preview';
    frame.setAttribute('sandbox','allow-scripts allow-forms allow-popups');
    frame.referrerPolicy = 'no-referrer';
    frame.src = url;
    view.append(frame);
  }
  function visit(url) {
    if (url !== pages[index]) pages.splice(++index, pages.length, url);
    render();
  }
  el.visit = visit;
  back.onclick = () => { if (index) { index--; render(); } };
  forward.onclick = () => { if (index+1 < pages.length) { index++; render(); } };
  reload.onclick = render;
  start.onclick = () => visit('');
  field.onfocus = () => field.select();
  home.onclick = e => {
    const link = e.target.closest('[data-site]');
    if (link) visit(PROJECTS[link.dataset.site].live);
  };
  $('form',root).onsubmit = e => {
    e.preventDefault();
    const q = field.value.trim();
    if (!q) return;
    if (/^https?:\/\//i.test(q) || /^[\w-]+(\.[\w-]+)+(:\d+)?([/?#]\S*)?$/.test(q)) {
      try {
        const url = new URL(/^https?:/i.test(q) ? q : 'https://'+q);
        if (!url.username && !url.password) return visit(url.href);
      } catch { /* Search incomplete addresses. */ }
    }
    window.open('https://www.google.com/search?q='+encodeURIComponent(q),'_blank','noopener,noreferrer');
  };
  render();
}

function initNotes(el) {
  const editor = $('textarea',el), status = $('footer',el), key = 'paul.desktop.notes';
  function update(save) {
    try {
      if (save) localStorage.setItem(key,editor.value);
      else editor.value = localStorage.getItem(key) || '';
      status.textContent = editor.value.length+' characters · '+(editor.value ? 'Saved on this device' : 'Autosaves on this device');
    } catch { status.textContent = 'Storage unavailable · Copy your note before closing'; }
  }
  update(false);
  editor.oninput = () => update(true);
  editor.focus({preventScroll:true});
}

function initCalc(el) {
  const pad = $('.calc',el), out = $('output',pad);
  let entry = '0', left = 0, operator = '', fresh = true;
  function press(k) {
    if (k === 'C' || entry === 'Error') {
      entry = '0'; left = 0; operator = ''; fresh = true;
    }
    if (/^[0-9.]$/.test(k)) {
      if (fresh) entry = '0';
      fresh = false;
      if (k === '.') { if (!entry.includes('.')) entry += '.'; }
      else if (entry.length < 14) entry = entry === '0' ? k : entry+k;
    } else if (k === '⌫') {
      if (!fresh) entry = entry.slice(0,-1).replace(/^-?$/,'0');
    } else if (k === '±' || k === '%') {
      const base = operator === '+' || operator === '−' ? left : 1;
      entry = String(k === '±' ? -Number(entry) : Number(entry)*base/100);
      fresh = false;
    } else if ('+−×÷='.includes(k)) {
      const n = Number(entry);
      if (!fresh && operator) {
        const result = {'+':left+n,'−':left-n,'×':left*n,'÷':left/n}[operator];
        entry = Number.isFinite(result) ? String(+result.toPrecision(12)) : 'Error';
      }
      left = Number(entry);
      operator = k === '=' ? '' : k;
      fresh = true;
    }
    out.textContent = entry;
    pad.querySelectorAll('button').forEach(b => b.classList.toggle('pending',fresh && b.textContent === operator));
  }
  pad.onclick = e => { if (e.target.matches('button')) press(e.target.textContent); };
  pad.tabIndex = 0;
  pad.focus({preventScroll:true});
  pad.onkeydown = e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const k = {'*':'×','/':'÷','-':'−',Enter:'=',Backspace:'⌫',Delete:'C'}[e.key] || e.key;
    if (/^[0-9.+−×÷=%⌫C]$/.test(k)) { e.preventDefault(); press(k); }
  };
}

/* ---------- desktop icons ---------- */
const icons = $('#pc-icons');
icons.innerHTML = DESKTOP.map(id => `<button class="icon" data-app="${id}">${ICON[APPS[id].icon]}<span>${APPS[id].label}</span></button>`).join('');
const touch = matchMedia('(hover: none)').matches;
icons.addEventListener('click', e => {
  const b = e.target.closest('.icon'); if (!b) return;
  icons.querySelectorAll('.sel').forEach(n => n.classList.remove('sel')); b.classList.add('sel');
  if (touch || pc.classList.contains('full')) open(b.dataset.app);   // phones and the full-screen layout: one tap/click opens
});
icons.addEventListener('dblclick', e => { const b = e.target.closest('.icon'); if (b) open(b.dataset.app); });
icons.addEventListener('keydown', e => { const b = e.target.closest('.icon'); if (b && e.key === 'Enter') open(b.dataset.app); });
$('#pc .wallpaper').addEventListener('pointerdown', () => { icons.querySelectorAll('.sel').forEach(n => n.classList.remove('sel')); closeStart(); });


/* ---------- a sticky note on the desktop: Paul's to-do ---------- */
const sticky = document.createElement('aside'); sticky.className = 'sticky'; sticky.setAttribute('aria-label', "Paul's to-do list");
sticky.innerHTML = `<b>to-do ✍️</b><ul>
  <li class="done">Programmer Analyst diploma</li><li class="done">Internship @ Interact Health PRO</li><li class="done">Launch Followbase</li>
  <li class="done">Ship PickArt with the L’Original team</li><li>Grow Followbase</li><li>First full-time dev role → <button data-open="contact">you?</button></li></ul>`;
sticky.addEventListener('click', e => { if (e.target.closest('[data-open]')) open('contact'); });
$('#windows').before(sticky);

/* ---------- windows ---------- */
let z = 10, cascade = 0;
const wins = new Map();                                     // id -> {el, btn}
const CAP = `<span class="cap"><button class="mn" aria-label="Minimize"><svg viewBox="0 0 10 10"><path d="M0 5h10"/></svg></button>
  <button class="mx" aria-label="Maximize"><svg viewBox="0 0 10 10"><rect x=".5" y=".5" width="9" height="9"/></svg></button>
  <button class="x" aria-label="Close"><svg viewBox="0 0 10 10"><path d="M0 0l10 10M10 0 0 10"/></svg></button></span>`;
function focusWin(id) {
  wins.forEach((w, k) => { w.el.classList.toggle('inactive', k !== id); w.btn?.classList.toggle('active', k === id && !w.el.classList.contains('min')); });
  const w = wins.get(id); if (w) { w.el.style.zIndex = ++z; w.el.classList.remove('min'); w.btn?.classList.add('active'); }
}
function open(id) {
  closeStart();
  if (wins.has(id)) { focusWin(id); return; }
  const a = APPS[id], el = document.createElement('article');
  el.className = 'win'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', a.label);
  el.innerHTML = `<div class="titlebar"><span class="ti">${ICON[a.icon]}${a.title}</span>${CAP}</div><div class="body">${a.html()}</div>`;
  const W = Math.min(a.w, PW() - 24), H = Math.min(a.h, PH() - TB() - 12), off = 24 * (cascade++ % 6);
  Object.assign(el.style, {width: W + 'px', height: H + 'px', left: Math.max(8, Math.min(PW()-W-8, (PW() - W) / 2 - 60 + off)) + 'px', top: Math.max(6, Math.min(PH()-TB()-H-6, (PH() - TB() - H) / 2 - 20 + off)) + 'px'});
  if (a.max || pc.classList.contains('full')) el.classList.add('max');   // full-screen desktop on phones: every window fills it
  layer.append(el);
  a.init?.(el);
  const btn = taskButton(id);
  wins.set(id, {el, btn});
  el.querySelector('.x').addEventListener('click', () => close(id));
  el.querySelector('.mn').addEventListener('click', () => { el.classList.add('min'); btn?.classList.remove('active'); });
  el.querySelector('.mx').addEventListener('click', () => el.classList.toggle('max'));
  el.querySelector('.titlebar').addEventListener('dblclick', e => { if (!e.target.closest('.cap')) el.classList.toggle('max'); });
  el.addEventListener('pointerdown', () => focusWin(id));
  dragBy(el, el.querySelector('.titlebar'));
  focusWin(id);
}
// The browser window changed size, so the desktop did too: keep open windows on it, at the same relative spot and as big as
// they fit. On a phone-sized screen they fill it, and go back to normal when there is room again.
let deskW = 0, deskH = 0;
new ResizeObserver(() => {
  const w = pc.offsetWidth, h = pc.offsetHeight;
  if (!w || (w === deskW && h === deskH)) return;           // hidden (you're away from the computer), or nothing changed
  const ow = deskW || w, oh = (deskH || h) - TB(), full = pc.classList.contains('full');
  deskW = w; deskH = h;
  wins.forEach(({el}, id) => {
    if (full) { if (!el.classList.contains('max')) { el.classList.add('max'); el.dataset.fit = 1; } return; }
    if (el.dataset.fit) { el.classList.remove('max'); delete el.dataset.fit; }
    const a = APPS[id], w0 = parseFloat(el.style.width), h0 = parseFloat(el.style.height), H0 = h - TB();
    const W = Math.min(a.w, w - 24), H = Math.min(a.h, H0 - 12);
    const at = (pos, room, now) => Math.max(0, Math.min(1, room > 0 ? pos / room : .5)) * Math.max(0, now);
    Object.assign(el.style, {width: W + 'px', height: H + 'px', left: at(parseFloat(el.style.left), ow - w0, w - W) + 'px', top: at(parseFloat(el.style.top), oh - h0, H0 - H) + 'px'});
  });
}).observe(pc);
function close(id) {
  const w = wins.get(id); if (!w) return;
  w.el.remove(); wins.delete(id);
  if (w.btn) { if (w.btn.dataset.pinned) w.btn.classList.remove('open', 'active'); else w.btn.remove(); }
}
function closeTop() {
  if (startMenu.classList.contains('open')) { closeStart(); return true; }
  const pw = wins.get('projects'); if (pw && !pw.el.classList.contains('min') && pw.el.showcaseBack?.()) return true;
  let top = null; wins.forEach((w, id) => { if (!w.el.classList.contains('min') && (!top || +w.el.style.zIndex > +wins.get(top).el.style.zIndex)) top = id; });
  if (!top) return false; close(top); return true;
}
function dragBy(el, handle) {
  handle.addEventListener('pointerdown', e => {
    if (e.target.closest('.cap') || el.classList.contains('max')) return;
    // the desktop is scaled onto the monitor, so screen movement is converted back into desktop pixels
    const s = pc.getBoundingClientRect().width / PW() || 1, sx = e.clientX, sy = e.clientY, l0 = el.offsetLeft, t0 = el.offsetTop;
    handle.setPointerCapture(e.pointerId);
    const move = ev => { el.style.left = Math.max(-el.offsetWidth + 80, Math.min(PW() - 80, l0 + (ev.clientX - sx) / s)) + 'px'; el.style.top = Math.max(0, Math.min(PH() - 90, t0 + (ev.clientY - sy) / s)) + 'px'; };
    const up = () => { handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); };
    handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', up);
  });
}

/* ---------- projects showcase ---------- */
function initShowcase(win) {
  const root = win.querySelector('.showcase'), list = root.querySelector('.sc-list'), peek = root.querySelector('.sc-peek'), page = root.querySelector('.sc-case');
  const rows = [...root.querySelectorAll('.sc-row')];
  let cur = -1, px = 0, py = 0, tx = 0, ty = 0, raf = 0;
  const follow = () => { px += (tx - px) * .18; py += (ty - py) * .18; peek.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) rotate(${((tx - px) * .04).toFixed(2)}deg)`;
    raf = Math.abs(tx - px) + Math.abs(ty - py) > .3 ? requestAnimationFrame(follow) : 0; };
  const hover = i => {
    if (i === cur) return; cur = i;
    rows.forEach((r, k) => r.classList.toggle('on', k === i)); list.classList.toggle('hovering', i >= 0);
    if (i >= 0) { peek.innerHTML = cover(PROJECTS[i]); peek.classList.add('show'); } else peek.classList.remove('show');
  };
  list.addEventListener('pointermove', e => {
    const r = list.getBoundingClientRect(), s = r.width / list.offsetWidth || 1;      // desktop is scaled onto the monitor
    tx = (e.clientX - r.left) / s + 24; ty = (e.clientY - r.top) / s - 90;
    const row = e.target.closest('.sc-row'); hover(row ? +row.dataset.i : -1);
    if (!raf) raf = requestAnimationFrame(follow);
  });
  list.addEventListener('pointerleave', () => hover(-1));
  list.addEventListener('click', e => { const row = e.target.closest('.sc-row'); if (row) openCase(+row.dataset.i); });
  root.addEventListener('keydown', e => {
    if (!page.hidden) { if (e.key === 'Escape') { e.stopPropagation(); closeCase(); } return; }
    const i = rows.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))); rows[n].focus(); }
  });
  rows.forEach((r, i) => r.addEventListener('focus', () => { hover(i); const b = r.getBoundingClientRect(), l = list.getBoundingClientRect(), s = l.width / list.offsetWidth || 1; tx = list.offsetWidth * .62; ty = (b.top - l.top) / s - 60; if (!raf) raf = requestAnimationFrame(follow); }));
  function openCase(i) {
    const p = PROJECTS[i], link = (u, t) => u ? `<a class="sc-btn" href="${esc(u)}" target="_blank" rel="noopener">${t} ↗</a>` : '';
    page.innerHTML = `
      <button class="sc-back">← All projects</button>
      <div class="sc-hero">${cover(p, 'big')}</div>
      <div class="sc-title"><span class="sc-n">${String(i + 1).padStart(2, '0')}</span><h2>${esc(p.name)}</h2><span class="sc-meta">${esc(p.role)}${p.year ? ' · ' + esc(p.year) : ''}</span></div>
      ${p.intern ? '<p class="sc-note">Internship · team project. I contributed one part of this site; it was not built by me alone.</p>' : p.tag === 'Concept' ? '<p class="sc-note">Concept · built for a real estate broker who decided not to launch it. Designed and developed by me.</p>' : ''}
      <p class="sc-line">${esc(p.line)}</p>
      <div class="sc-cols">
        <div><h4>The challenge</h4><p>${esc(p.challenge)}</p></div>
        <div><h4>What I built</h4><p>${esc(p.built)}</p></div>
        <div><h4>The result</h4><p>${esc(p.result)}</p></div>
      </div>
      ${p.deep ? `<div class="sc-deep">${p.deep.map(([h, t]) => `<section><h4>${esc(h)}</h4><p>${esc(t)}</p></section>`).join('')}</div>` : ''}
      <ul class="sc-stack">${p.stack.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="sc-links">${p.live ? '<button class="sc-btn" data-live>Live site →</button>' : ''}${link(p.code, 'Code')}</div>
      <nav class="sc-next">${i + 1 < PROJECTS.length ? `<button data-go="${i + 1}">Next: ${esc(PROJECTS[i + 1].name)} →</button>` : `<button data-go="0">Back to the first project →</button>`}</nav>`;
    page.hidden = false; list.hidden = true; page.scrollTop = 0; root.classList.add('reading');
    page.querySelector('.sc-back').addEventListener('click', closeCase);
    page.querySelector('[data-live]')?.addEventListener('click', () => {
      open('browser');
      wins.get('browser').el.visit(p.live);
    });
    page.querySelector('[data-go]').addEventListener('click', e => openCase(+e.currentTarget.dataset.go));
    page.querySelector('.sc-back').focus({preventScroll: true});
  }
  function closeCase() { page.hidden = true; list.hidden = false; root.classList.remove('reading'); hover(-1); rows[0]?.focus({preventScroll: true}); }
  win.showcaseBack = () => { if (page.hidden) return false; closeCase(); return true; };
}

/* ---------- taskbar ---------- */
const tbApps = $('#tb-apps');
PINNED.forEach(id => { const b = makeTb(id); b.dataset.pinned = 1; tbApps.append(b); });
function makeTb(id) {
  const b = document.createElement('button'); b.className = 'tb-btn'; b.dataset.app = id; b.title = APPS[id].label;
  b.innerHTML = ICON[APPS[id].icon];
  b.addEventListener('click', () => {
    const w = wins.get(id);
    if (!w) return open(id);
    if (w.el.classList.contains('min')) return focusWin(id);
    if (b.classList.contains('active')) { w.el.classList.add('min'); b.classList.remove('active'); } else focusWin(id);
  });
  return b;
}
function taskButton(id) {
  let b = tbApps.querySelector(`[data-app="${id}"]`);
  if (!b) { b = makeTb(id); tbApps.append(b); }
  b.classList.add('open'); return b;
}

/* ---------- start menu ---------- */
$('#sm-pins').innerHTML = DESKTOP.filter(id => id !== 'bin').concat(['bin']).map(id => `<button class="pin" data-app="${id}">${ICON[APPS[id].icon]}<span>${APPS[id].label}</span></button>`).join('');
$('#sm-recs').innerHTML = [['resume', 'Resume.pdf', 'Recently added'], ['projects', 'Projects', 'Recently opened'], ['about', 'About Paul', 'Updated today'], ['code', 'paul.js', 'Edited today']]
  .map(([id, n, s]) => `<button class="rec" data-app="${id}">${ICON[APPS[id].icon]}<span>${n}<small>${s}</small></span></button>`).join('');
startMenu.addEventListener('click', e => { const b = e.target.closest('[data-app]'); if (b) open(b.dataset.app); });
function closeStart() { startMenu.classList.remove('open'); startBtn.classList.remove('active'); }
startBtn.addEventListener('click', () => { const on = !startMenu.classList.contains('open'); startMenu.classList.toggle('open', on); startBtn.classList.toggle('active', on); if (on) $('#sm-q').focus({preventScroll: true}); });
$('#tb-search').addEventListener('click', () => { startMenu.classList.add('open'); startBtn.classList.add('active'); $('#sm-q').focus({preventScroll: true}); });
$('#sm-q').addEventListener('input', e => {                 // search filters the pinned apps
  const q = e.target.value.trim().toLowerCase();
  startMenu.querySelectorAll('.pin').forEach(p => p.hidden = !!q && !p.textContent.toLowerCase().includes(q));
});
$('#sm-q').addEventListener('keydown', e => { if (e.key === 'Enter') { const p = [...startMenu.querySelectorAll('.pin')].find(n => !n.hidden); if (p) open(p.dataset.app); } });
// the power button stands you up from the desk (desk.js binds [data-leave])

/* ---------- clock ---------- */
function tick() {
  const d = new Date();
  $('#tb-time').textContent = d.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
  $('#tb-date').textContent = d.toLocaleDateString();
}
tick(); setInterval(tick, 10000);

// static icons in the markup
document.querySelectorAll('[data-icon]').forEach(n => { n.innerHTML = ICON[n.dataset.icon] + n.innerHTML; });

window.PC = {open, close, closeTop};
window.PROJECTS = PROJECTS;                                 // the phone (desk.js) lists the same projects
})();
