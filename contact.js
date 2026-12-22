/* Messages from the contact forms: the quick view, Mail on the computer and Mail on the phone.
   ENDPOINT is the Cloudflare Worker in deploy/contact-worker, which emails them to Paul. If it can't deliver,
   this rejects and the forms open the visitor's own email app instead (sendToPaul.mailto). */
const ENDPOINT = '/api/contact';
// the mail server can take 10 seconds or so to accept a message, so wait for a real answer
window.sendToPaul = async function (msg) {
  const r = await fetch(ENDPOINT, {method: 'POST', signal: AbortSignal.timeout(30000), headers: {'Content-Type': 'application/json'}, body: JSON.stringify(msg)});
  if (!r.ok) throw new Error('not delivered');
};
window.sendToPaul.mailto = (subj, body) => `mailto:annanpaul@icloud.com?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
