import type { Page } from '@playwright/test';
import type { Payment } from '../payment-types.js';

export class PaymentPage {
  constructor(private readonly page: Page) {}
  async open(id: string) {
    return this.page.goto(`/payments/${encodeURIComponent(id)}`);
  }
  get missingHeading() {
    return this.page.getByRole('heading', { name: 'Payment not found' });
  }
  async readPayment(): Promise<Payment> {
    const [id, visibleAmount, status] = await Promise.all([
      this.page.getByTestId('payment-id').innerText(),
      this.page.getByTestId('payment-amount').innerText(),
      this.page.getByTestId('payment-status').innerText(),
    ]);
    const match = /^([A-Z]{3}) (\d+)\.(\d{2})$/.exec(visibleAmount.trim());
    if (!match) throw new Error(`Unexpected visible amount: ${visibleAmount}`);
    const [, currency, whole, cents] = match;
    return { id, amountMinor: Number(whole) * 100 + Number(cents), currency, status };
  }
}
