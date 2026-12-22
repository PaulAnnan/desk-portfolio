/* The second (portrait) monitor: VS Code with this site's own source open. It comes on when you sign in to Windows
   (desk.css .screen2) and is only a picture: nothing in it is clickable. desk.js warps it onto the glass. */
window.makeVSCode = function (srcUrl) {
  const el = document.createElement('div');
  el.className = 'screen2'; el.setAttribute('aria-hidden', 'true');
  const ico = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;
  el.innerHTML = `
    <div class="vs-title">${ico('<path d="M17 3 7 12l10 9 4-2V5zM7 12 3 9v6z" stroke="#3ea6ff"/>')}<i>File</i><i>Edit</i><i>Selection</i><i>View</i><i>Go</i><b>desk.js — paulcodes-site</b><u>–</u><u>▢</u><u>✕</u></div>
    <div class="vs-main">
      <div class="vs-act">
        <span class="on">${ico('<path d="M8 3h8l4 4v10H8zM8 7H4v14h12v-4"/>')}</span>
        <span>${ico('<circle cx="14" cy="10" r="6"/><path d="m10 14-6 6"/>')}</span>
        <span>${ico('<circle cx="7" cy="5" r="2"/><circle cx="7" cy="19" r="2"/><circle cx="17" cy="8" r="2"/><path d="M7 7v10M17 10c0 4-10 2-10 7"/>')}</span>
        <span>${ico('<path d="M8 4v16l12-8zM4 8h3M4 12h3M4 16h3"/>')}</span>
        <span>${ico('<path d="M4 4h7v7H4zM4 13h7v7H4zM13 13h7v7h-7zM14 3h7v7h-7z"/>')}</span>
      </div>
      <div class="vs-ed">
        <div class="vs-tabs"><span class="on"><em>JS</em>desk.js<s>✕</s></span><span><em>JS</em>pc.js</span><span><em class="c">#</em>desk.css</span><span><em class="h">&lt;&gt;</em>index.html</span></div>
        <div class="vs-path">paulcodes-site › <em>JS</em> desk.js › <b>ƒ</b> fitQuad</div>
        <div class="vs-code"><pre></pre><div class="vs-map"></div></div>
        <div class="vs-term"><div class="vs-tt"><span>PROBLEMS</span><span>OUTPUT</span><span class="on">TERMINAL</span></div>
<pre>PS C:\\paulcodes-site&gt; <y>git</y> status
On branch main
nothing to commit, working tree clean
PS C:\\paulcodes-site&gt; <i class="vs-caret"></i></pre></div>
      </div>
    </div>
    <div class="vs-status"><span class="rm">&gt;&lt;</span><span>⎇ main</span><span>⊗ 0 ⚠ 0</span><span class="r">Ln <b class="ln"></b>, Col 1</span><span>UTF-8</span><span>JavaScript</span></div>`;

  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const TOKEN = /(\/\/.*|\/\*.*?\*\/)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`)|\b(if|else|return|for|of|in|while|new|await|try|catch|throw|break|continue)\b|\b(const|let|var|function|async|class|true|false|null|undefined|typeof|void|this)\b|\b(\d*\.?\d+)\b|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)|([^A-Za-z_$'"`\/\d]+|.)/g;
  const CLS = ['cm', 'st', 'kc', 'kw', 'nu', 'fn', 'va', ''];
  const paint = line => [...line.matchAll(TOKEN)].map(m => { const i = m.slice(1).findIndex(x => x !== undefined); return CLS[i] ? `<span class="${CLS[i]}">${esc(m[0])}</span>` : esc(m[0]); }).join('');

  // the code is the real file the page is running, from its "warp an element" section on
  fetch(srcUrl).then(r => r.ok ? r.text() : Promise.reject()).then(src => {
    const all = src.split(/\r?\n/), from = Math.max(0, all.findIndex(l => l.includes('warp an element'))), cur = 9;
    const lines = all.slice(from, from + 60);
    el.querySelector('.vs-code pre').innerHTML = lines.map((l, i) => `<div${i === cur ? ' class="cur"' : ''}><b>${from + i + 1}</b>${paint(l)}${i === cur ? '<i class="vs-caret"></i>' : ''}</div>`).join('');
    el.querySelector('.ln').textContent = from + cur + 1;
    el.querySelector('.vs-map').innerHTML = all.slice(from, from + 190).map(l => { const t = l.trimStart(); return `<i class="${/^(\/\/|\/\*)/.test(t) ? 'cm' : /^(const|let|function)/.test(t) ? 'kw' : ''}" style="margin-left:${Math.min(12, l.length - t.length)}px;width:${Math.min(40, t.length * .4).toFixed(0)}px"></i>`; }).join('');
  }).catch(() => {});
  return el;
};
