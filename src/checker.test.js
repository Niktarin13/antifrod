import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkTransaction } from './checker.js';

/** Safe-by-default fixture — override only the field under test */
const BASE_TX = {
  id: 'txn_test',
  amount: 1000,        // safe: below LARGE_AMOUNT threshold
  hour: 12,            // safe: daytime
  country: 'RU',       // safe: matches userCountry
  userCountry: 'RU',
  isNewDevice: false,  // safe
};

// ─── Base case ────────────────────────────────────────────────────────────────

describe('base case', () => {
  it('should return LOW with empty triggeredRules when no rules fire', () => {
    const result = checkTransaction(BASE_TX);
    assert.equal(result.riskLevel, 'LOW');
    assert.deepEqual(result.triggeredRules, []);
    assert.equal(result.transactionId, 'txn_test');
  });
});

// ─── R1: LARGE_AMOUNT ─────────────────────────────────────────────────────────

describe('R1 — LARGE_AMOUNT', () => {
  it('should return HIGH when amount > 100_000', () => {
    const result = checkTransaction({ ...BASE_TX, amount: 150_000 });
    assert.equal(result.riskLevel, 'HIGH');
    assert.ok(result.triggeredRules.includes('LARGE_AMOUNT'));
  });

  it('should not trigger when amount equals 100_000 (boundary)', () => {
    const result = checkTransaction({ ...BASE_TX, amount: 100_000 });
    assert.ok(!result.triggeredRules.includes('LARGE_AMOUNT'));
    assert.equal(result.riskLevel, 'LOW');
  });
});

// ─── R2: NIGHT_OPERATION ──────────────────────────────────────────────────────

describe('R2 — NIGHT_OPERATION', () => {
  it('should return MEDIUM when hour < 6', () => {
    const result = checkTransaction({ ...BASE_TX, hour: 3 });
    assert.equal(result.riskLevel, 'MEDIUM');
    assert.ok(result.triggeredRules.includes('NIGHT_OPERATION'));
  });

  it('should return MEDIUM when hour > 23 — not reachable in 0–23 range, boundary at 23 is safe', () => {
    const result = checkTransaction({ ...BASE_TX, hour: 23 });
    assert.ok(!result.triggeredRules.includes('NIGHT_OPERATION'));
  });

  it('should not trigger at hour 6 (boundary)', () => {
    const result = checkTransaction({ ...BASE_TX, hour: 6 });
    assert.ok(!result.triggeredRules.includes('NIGHT_OPERATION'));
  });
});

// ─── R3: FOREIGN_COUNTRY ─────────────────────────────────────────────────────

describe('R3 — FOREIGN_COUNTRY', () => {
  it('should return MEDIUM when country differs from userCountry', () => {
    const result = checkTransaction({ ...BASE_TX, country: 'CN' });
    assert.equal(result.riskLevel, 'MEDIUM');
    assert.ok(result.triggeredRules.includes('FOREIGN_COUNTRY'));
  });

  it('should not trigger when country matches userCountry', () => {
    const result = checkTransaction({ ...BASE_TX, country: 'RU' });
    assert.ok(!result.triggeredRules.includes('FOREIGN_COUNTRY'));
  });
});

// ─── R4: NEW_DEVICE ───────────────────────────────────────────────────────────

describe('R4 — NEW_DEVICE', () => {
  it('should return MEDIUM when isNewDevice is true', () => {
    const result = checkTransaction({ ...BASE_TX, isNewDevice: true });
    assert.equal(result.riskLevel, 'MEDIUM');
    assert.ok(result.triggeredRules.includes('NEW_DEVICE'));
  });

  it('should not trigger when isNewDevice is false', () => {
    const result = checkTransaction({ ...BASE_TX, isNewDevice: false });
    assert.ok(!result.triggeredRules.includes('NEW_DEVICE'));
  });
});

// ─── Aggregation ──────────────────────────────────────────────────────────────

describe('aggregation — two MEDIUM rules → HIGH', () => {
  it('NIGHT_OPERATION + FOREIGN_COUNTRY → HIGH', () => {
    const result = checkTransaction({ ...BASE_TX, hour: 3, country: 'CN' });
    assert.equal(result.riskLevel, 'HIGH');
    assert.ok(result.triggeredRules.includes('NIGHT_OPERATION'));
    assert.ok(result.triggeredRules.includes('FOREIGN_COUNTRY'));
  });

  it('NIGHT_OPERATION + NEW_DEVICE → HIGH', () => {
    const result = checkTransaction({ ...BASE_TX, hour: 3, isNewDevice: true });
    assert.equal(result.riskLevel, 'HIGH');
  });

  it('FOREIGN_COUNTRY + NEW_DEVICE → HIGH', () => {
    const result = checkTransaction({ ...BASE_TX, country: 'DE', isNewDevice: true });
    assert.equal(result.riskLevel, 'HIGH');
  });
});

describe('aggregation — HIGH rule overrides everything', () => {
  it('LARGE_AMOUNT alone → HIGH regardless of other rules', () => {
    const result = checkTransaction({ ...BASE_TX, amount: 200_000 });
    assert.equal(result.riskLevel, 'HIGH');
    assert.ok(result.triggeredRules.includes('LARGE_AMOUNT'));
  });

  it('LARGE_AMOUNT + safe conditions → still HIGH', () => {
    const result = checkTransaction({ ...BASE_TX, amount: 200_000, isNewDevice: false });
    assert.equal(result.riskLevel, 'HIGH');
  });
});
