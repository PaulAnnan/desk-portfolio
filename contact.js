/* Messages from the contact forms: the quick view, Mail on the computer and Mail on the phone.
   There is no sending service yet: set ENDPOINT to a URL that accepts {name, from, subj, body} as JSON and answers 2xx.
   Until then (or if it fails) this rejects, and the forms open the visitor's own email app (sendToPaul.mailto). */
const ENDPOINT = '';
window.sendToPaul = async function (msg) {
  if (!ENDPOINT) throw new Error('no sending service');
  const r = await fetch(ENDPOINT, {method: 'POST', signal: AbortSignal.timeout(8000), headers: {'Content-Type': 'application/json'}, body: JSON.stringify(msg)});
  if (!r.ok) throw new Error('not delivered');
};
window.sendToPaul.mailto = (subj, body) => `mailto:annanpaul@icloud.com?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
