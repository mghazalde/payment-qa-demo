import { expect, test } from '@playwright/test';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { PaymentPage } from './pages/PaymentPage.js';
import { compare } from "./compare.js";
import type { Payment, Difference } from './payment-types.js';

function readLedger(id: string): Payment | undefined {
  const db = new DatabaseSync(resolve('.demo/ledger.sqlite'), { readOnly: true });
  try {
    return db.prepare('SELECT id, amount_minor AS amountMinor, currency, status FROM payments WHERE id = ?').get(id) as Payment | undefined;
  } finally {
    db.close();
  }
}

const cases: { id: string; name: string; differences: Difference[] }[] = [
  { id: 'DEMO-1001', name: 'Matching payment agrees across UI, API and DB', differences: [] },
  { id: 'DEMO-1002', name: 'Detect a one-cent error in the API only', differences: [{ layer: 'API', field: 'amountMinor', ledger: 2599, actual: 2600 }] },
  { id: 'DEMO-1003', name: 'Detect stale payment status in the UI only', differences: [{ layer: 'UI', field: 'status', ledger: 'CAPTURED', actual: 'PENDING' }] },
];
for (const scenario of cases) {
  test(`${scenario.id}: ${scenario.name}`, async ({ page, request }, testInfo) => {
    const paymentPage = new PaymentPage(page);
    const UI = await test.step('Read visible payment ID, amount, currency and status', async () => {
      expect((await paymentPage.open(scenario.id))?.status()).toBe(200);
      return paymentPage.readPayment();
    });
    const API = await test.step('Read the real HTTP endpoint independently', async () => {
      const response = await request.get(`/api/payments/${scenario.id}`);
      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toContain('application/json');
      return (await response.json()) as Payment;
    });
    const DB = await test.step('Query the SQLite file directly in read-only mode', () => {
      const row = readLedger(scenario.id);
      const expected = { id: scenario.id, amountMinor: 2599, currency: 'EUR', status: 'CAPTURED' };
      expect(row).toEqual(expected);
      return row!;
    });
    const values = { UI, API, DB };
    const diffs = compare(values);
    await testInfo.attach(`${scenario.id}-layer-evidence`, {
      body: JSON.stringify({ id: scenario.id, name: scenario.name, values, diffs }, null, 2),
      contentType: 'application/json',
    });
    await testInfo.attach(`${scenario.id}-browser`, {body: await page.screenshot({fullPage: true}), contentType: 'image/png'});
    await test.step('Require the exact expected list of discrepancies', () => {
      expect(diffs).toEqual(scenario.differences);
    });
  });
}

test('DEMO-9999: unknown payment is absent in UI, API and DB', async ({ page, request }, testInfo) => {
  const paymentPage = new PaymentPage(page);
  const UI = (await paymentPage.open('DEMO-9999'))?.status();
  await expect(paymentPage.missingHeading).toBeVisible();
  const response = await request.get('/api/payments/DEMO-9999');
  const API = response.status();
  const body = await response.json();
  const DB = readLedger('DEMO-9999') ?? null;
  await testInfo.attach('DEMO-9999-layer-evidence', {
    body: JSON.stringify({id: 'DEMO-9999', UI, API, DB, body}, null, 2), contentType: 'application/json',
  });
  expect({ UI, API, DB, body }).toEqual({ UI: 404, API: 404, DB: null, body: { error: 'PAYMENT_NOT_FOUND' } });
});
