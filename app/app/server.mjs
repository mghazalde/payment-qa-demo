import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { createDemoLedger, ledgerPath } from './seed.mjs';

const port = Number(process.env.PORT ?? 4178);
const host = '127.0.0.1';
const names = {
  'DEMO-1001': 'Matching payment',
  'DEMO-1002': 'API amount drift',
  'DEMO-1003': 'Stale UI status',
};
const css = readFileSync(new URL('./style.css', import.meta.url));
const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; style-src 'self'; base-uri 'none'; form-action 'none'",
};
createDemoLedger();
const db = new DatabaseSync(ledgerPath, { readOnly: true });
const selectPayment = db.prepare('SELECT id, amount_minor, currency, status FROM payments WHERE id = ?');

const send = (res, status, type, payload) => res.writeHead(status, { ...headers, 'Content-Type': type }).end(payload);
const json = (res, status, value) => send(res, status, 'application/json; charset=utf-8', JSON.stringify(value));
const html = (res, status, value) => send(res, status, 'text/html; charset=utf-8', value);
function layout(body) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Payment QA Sandbox</title><link rel="stylesheet" href="/style.css"><main><header><p class="eyebrow">QA SANDBOX <span>·</span> SYNTHETIC DATA</p><h1>Payment consistency</h1><p>One payment, three independent reads. No bank or payment processor is connected.</p></header>
  <nav aria-label="Demo scenarios">${Object.entries(names).map(([id, name]) => `<a href="/payments/${id}">${name}</a>`).join('')}</nav>${body}<footer>Local, read-only demo. No real payment is created or moved.</footer></main></html>`;
}
function render(row) {
  const { id, amount_minor, currency } = row;
  // Known test fixture: simulate a UI that incorrectly displays an earlier status.
  const status = id === 'DEMO-1003' ? 'PENDING' : row.status;
  const amount = (amount_minor / 100).toFixed(2);
  return layout(`<section class="payment" aria-labelledby="payment-title">
    <div class="section-top"><div><p class="eyebrow">BROWSER UI</p><h2 id="payment-title">${names[id]}</h2></div><span class="pill${status === 'PENDING' ? ' pending' : ''}" data-testid="payment-status">${status}</span></div>
    <dl><div><dt>Amount</dt><dd data-testid="payment-amount">${currency} ${amount}</dd></div><div><dt>Payment ID</dt><dd data-testid="payment-id">${id}</dd></div></dl>
    <a class="api" href="/api/payments/${id}">View HTTP API response <span aria-hidden="true">↗</span></a>
  </section>`);
}
const server = createServer((req, res) => {
  if (req.method !== 'GET') return json(res, 405, { error: 'METHOD_NOT_ALLOWED' });
  const path = (req.url ?? '/').split('?')[0];
  if (path === '/') return res.writeHead(302, { ...headers, Location: '/payments/DEMO-1001' }).end();
  if (path === '/style.css') return send(res, 200, 'text/css; charset=utf-8', css);
  const match = /^(\/api)?\/payments\/(DEMO-\d{4})$/.exec(path);
  if (!match) return html(res, 404, layout('<h2>Page not found</h2>'));
  const [, api, id] = match;
  const row = Object.hasOwn(names, id) ? selectPayment.get(id) : undefined;
  if (!row) return api ? json(res, 404, { error: 'PAYMENT_NOT_FOUND' }) : html(res, 404, layout('<h2>Payment not found</h2>'));
  if (!api) return html(res, 200, render(row));
  // Known test fixture: simulate a one-cent error in API serialization.
  return json(res, 200, { id, amountMinor: row.amount_minor + (id === 'DEMO-1002' ? 1 : 0), currency: row.currency, status: row.status });
});
server.listen(port, host, () => console.log(`Payment QA Sandbox: http://${host}:${port}`));
