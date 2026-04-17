/**
 * @typedef {Object} Transaction
 * @property {string}  id          - Unique transaction identifier
 * @property {number}  amount      - Amount in rubles
 * @property {number}  hour        - Hour of operation (0–23)
 * @property {string}  country     - Two-letter country code of the operation ("RU", "CN", …)
 * @property {string}  userCountry - Two-letter country code of user registration
 * @property {boolean} isNewDevice - Whether the operation was performed from a new device
 */

/**
 * @typedef {Object} RuleResult
 * @property {string}          name      - Rule identifier in SCREAMING_SNAKE_CASE
 * @property {'HIGH'|'MEDIUM'} weight    - Risk weight of this rule
 * @property {boolean}         triggered - Whether the rule fired for the given transaction
 */

/**
 * @typedef {Object} CheckResult
 * @property {string}            transactionId  - Echoed from Transaction.id
 * @property {'LOW'|'MEDIUM'|'HIGH'} riskLevel  - Aggregated risk level
 * @property {string[]}          triggeredRules - Names of all rules that fired
 */

// ─── Rules ────────────────────────────────────────────────────────────────────

/** @param {Transaction} tx @returns {RuleResult} */
function ruleLargeAmount(tx) {
  return { name: 'LARGE_AMOUNT', weight: 'HIGH', triggered: tx.amount > 100_000 };
}

/** @param {Transaction} tx @returns {RuleResult} */
function ruleNightOperation(tx) {
  return { name: 'NIGHT_OPERATION', weight: 'MEDIUM', triggered: tx.hour < 6 || tx.hour > 23 };
}

/** @param {Transaction} tx @returns {RuleResult} */
function ruleForeignCountry(tx) {
  return { name: 'FOREIGN_COUNTRY', weight: 'MEDIUM', triggered: tx.country !== tx.userCountry };
}

/** @param {Transaction} tx @returns {RuleResult} */
function ruleNewDevice(tx) {
  return { name: 'NEW_DEVICE', weight: 'MEDIUM', triggered: tx.isNewDevice === true };
}

const RULES = [ruleLargeAmount, ruleNightOperation, ruleForeignCountry, ruleNewDevice];

// ─── Aggregator ───────────────────────────────────────────────────────────────

/**
 * Evaluates a transaction against all fraud rules and returns a risk assessment.
 *
 * Aggregation logic:
 *   - Any HIGH rule triggered           → riskLevel "HIGH"
 *   - Two or more MEDIUM rules triggered → riskLevel "HIGH"
 *   - Exactly one MEDIUM rule triggered  → riskLevel "MEDIUM"
 *   - No rules triggered                 → riskLevel "LOW"
 *
 * @param {Transaction} tx
 * @returns {CheckResult}
 */
export function checkTransaction(tx) {
  const triggered = RULES.map(rule => rule(tx)).filter(r => r.triggered);
  const triggeredRules = triggered.map(r => r.name);

  const hasHigh = triggered.some(r => r.weight === 'HIGH');
  const mediumCount = triggered.filter(r => r.weight === 'MEDIUM').length;

  let riskLevel = 'LOW';
  if (hasHigh || mediumCount >= 2) riskLevel = 'HIGH';
  else if (mediumCount === 1) riskLevel = 'MEDIUM';

  return { transactionId: tx.id, riskLevel, triggeredRules };
}
