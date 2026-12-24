export type Payment = { id: string; amountMinor: number; currency: string; status: string };
export type Layer = 'UI' | 'API' | 'DB';
export type Difference = { layer: Exclude<Layer, 'DB'>; field: keyof Payment; ledger: string | number; actual: string | number };
