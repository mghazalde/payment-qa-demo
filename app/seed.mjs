import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export const ledgerPath = resolve('.demo/ledger.sqlite');
export function createDemoLedger() {
  mkdirSync(dirname(ledgerPath), { recursive: true });
  const db = new DatabaseSync(ledgerPath);
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY, amount_minor INTEGER NOT NULL CHECK (amount_minor > 0),
      currency TEXT NOT NULL CHECK (currency = 'EUR'),
      status TEXT NOT NULL CHECK (status IN ('CAPTURED', 'PENDING'))
    ) STRICT`);
    db.exec('BEGIN');
    const upsert = db.prepare(`INSERT INTO payments VALUES (?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET amount_minor=excluded.amount_minor,
      currency=excluded.currency, status=excluded.status`);
    upsert.run('DEMO-1001', 2599, 'EUR', 'CAPTURED');
    upsert.run('DEMO-1002', 2599, 'EUR', 'CAPTURED');
    upsert.run('DEMO-1003', 2599, 'EUR', 'CAPTURED');
    db.exec('COMMIT');
  } finally {
    db.close();
  }
}
