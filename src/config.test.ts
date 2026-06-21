import test from 'node:test';
import assert from 'node:assert/strict';

const NETWORKS = ['MTN', 'AIRTEL', 'GLO', '9MOBILE'] as const;

test('network list includes four Nigerian carriers', () => {
  assert.equal(NETWORKS.length, 4);
  assert.ok(NETWORKS.includes('MTN'));
});

test('append orderId to return URL', () => {
  const base = 'http://localhost:5174/payment/return';
  const url = new URL(base);
  url.searchParams.set('orderId', 'abc-123');
  assert.equal(url.toString(), 'http://localhost:5174/payment/return?orderId=abc-123');
});
