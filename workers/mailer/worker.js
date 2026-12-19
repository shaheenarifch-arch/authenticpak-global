// authenticpak-mailer: emails each quote request from the global.authenticpakusa.com form
// to agents@getservices.ai, using Cloudflare Email Routing's free "send email" binding.
//
// Only the site's /api/quote function calls this Worker, through a service binding.
// It has no public URL (workers.dev route off), so nobody else can use it to send mail.
//
// Setup (once):
//   1. Cloudflare > authenticpakusa.com > Email > Email Routing: enable it, and add + verify
//      agents@getservices.ai as a destination address.
//      Help: https://developers.cloudflare.com/email-routing/get-started/enable-email-routing/
//   2. Deploy this Worker with the send_email binding named SEB (see wrangler.toml next to this file).
//      Help: https://developers.cloudflare.com/email-routing/email-workers/send-email-workers/
//   3. In the Pages project, add a service binding MAILER -> authenticpak-mailer.
import { EmailMessage } from 'cloudflare:email';

const FROM = 'quotes@authenticpakusa.com';
const FROM_NAME = 'AuthenticPak Global quotes';
const TO = 'agents@getservices.ai';

const b64 = (s) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
};
const wrap = (s) => s.replace(/.{1,76}/g, '$&\r\n');
const enc = (s) => '=?UTF-8?B?' + b64(s) + '?=';
const oneLine = (s) => String(s || '').replace(/[\r\n]+/g, ' ').trim();

function build(q) {
  const qty = [q.quantity, q.unit].filter(Boolean).join(' ');
  const subject = `Quote request ${q.id}: ${oneLine(q.product).slice(0, 60)} (${oneLine(qty)}) to ${oneLine(q.destination).slice(0, 40)}`;
  const rows = [
    ['Request', q.id],
    ['Received', q.received + ' (UTC)'],
    ['Name', q.name],
    ['Company', q.company],
    ['Email', q.email],
    ['Phone / WhatsApp', q.phone],
    ['Product', q.product],
    ['Size / grade', q.size],
    ['Quantity', qty],
    ['Packing', q.packing],
    ['Destination', q.destination],
    ['Message', q.message],
    ['Sent from page', q.page],
    ['Visitor country', q.country],
  ].filter(([, v]) => v);
  let text = 'New quote request from global.authenticpakusa.com\r\n\r\n';
  text += rows.map(([k, v]) => `${k}: ${String(v).replace(/\r?\n/g, '\r\n    ')}`).join('\r\n');
  text += '\r\n\r\n';
  if (q.email) text += 'Press Reply to answer the buyer by email.\r\n';
  if (q.phone) text += `WhatsApp the buyer: https://wa.me/${q.phone.replace(/\D/g, '')}\r\n`;
  text += 'All requests are also saved in Cloudflare (Workers KV namespace "authenticpak-quotes").\r\n';

  const headers = [
    `From: ${enc(FROM_NAME)} <${FROM}>`,
    `To: <${TO}>`,
    q.email ? `Reply-To: ${enc(oneLine(q.name))} <${oneLine(q.email)}>` : '',
    `Subject: ${enc(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@authenticpakusa.com>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
  ].filter(Boolean);
  return headers.join('\r\n') + '\r\n\r\n' + wrap(b64(text));
}

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response('Not found', { status: 404 });
    let q;
    try { q = await request.json(); } catch { return new Response('Bad JSON', { status: 400 }); }
    if (!q || !q.id || !q.product) return new Response('Missing fields', { status: 400 });
    try {
      await env.SEB.send(new EmailMessage(FROM, TO, build(q)));
      return new Response('sent');
    } catch (e) {
      return new Response('send failed: ' + (e && e.message), { status: 502 });
    }
  },
};
