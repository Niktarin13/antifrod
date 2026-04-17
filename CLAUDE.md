# CLAUDE.md — antifrod / fraud-rules-checker

## Start here

Before writing any code, read the documentation index:
→ **[docs/index.md](docs/index.md)**

It tells you where to find architecture, data shapes, rule contracts, ADRs, and RFCs.

---

## CRITICAL CONSTRAINTS

- **ES Modules only** — `import/export`, never `require()`. `package.json` has `"type": "module"`.
- **Zero external dependencies** — no jest, chai, lodash. Use `node:test` + `node:assert`. JavaScript was chosen over Python to eliminate setup friction — no venv, no pip.
- **Pure rule functions** — each rule takes a transaction object, returns `{ name, weight, triggered }`. No side effects, no I/O, no global state.
- **Node.js >= 18** — use built-in test runner (`node:test`). Do not suggest `--experimental` flags.
- **Never modify the `CheckResult` shape** — `{ transactionId, riskLevel, triggeredRules }` is the public contract. See `docs/architecture.md` for the full data shape.

---

## What leads to BETTER results

- Add a rule → add a test. Always paired.
- Test both the rule in isolation AND the aggregation outcome.
- Name rules in SCREAMING_SNAKE_CASE matching the `name` field in the returned object.
- Keep `checkTransaction` as a pure aggregator — it should only call rules and compute the result.
- Use descriptive `it('should return HIGH when...')` test names — they double as documentation.
- Commit message format: `feat: add RULE_NAME rule (RN)` where N is the rule number.
- Default to the simpler option — a beginner must understand the code in 30 seconds.

## What leads to WORSE results

- Installing any npm package — even `uuid`, `dayjs`, `lodash`. None are needed.
- Putting aggregation logic inside rule functions instead of `checkTransaction`.
- Writing tests that only check `riskLevel` and skip asserting `triggeredRules` contents.
- Using `console.log` for test output instead of assertions.
- Mixing CommonJS (`require`) with ES Modules — Node will throw a hard error.
- Changing existing rule weights without updating all affected tests.
- Over-engineering: no classes, no factory functions, no plugin systems — the simplicity is the point.

---

## Testing

```bash
npm test
```

```js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkTransaction } from './checker.js';

describe('RULE_NAME', () => {
  it('should trigger when <condition>', () => {
    const result = checkTransaction({ ...BASE_TX, fieldName: value });
    assert.equal(result.riskLevel, 'HIGH');
    assert.ok(result.triggeredRules.includes('RULE_NAME'));
  });
});
```

## Transaction fixture defaults

```js
const BASE_TX = {
  id: 'txn_test',
  amount: 1000,        // safe: below LARGE_AMOUNT threshold
  hour: 12,            // safe: daytime
  country: 'RU',       // safe: matches userCountry
  userCountry: 'RU',
  isNewDevice: false,  // safe
};
```

Override only the field relevant to the rule under test.

---

## Git workflow

1. Write code + tests
2. `npm test` — must be green before committing
3. `git add src/`
4. `git commit -m "feat: add <RULE_NAME> rule (R<N>)"`
5. Push branch → open PR → get review

Never commit with failing tests. Never force-push to `main`.

---

## REMINDERS (re-read before finishing any task)

- Did you read `docs/index.md` and the relevant doc before starting? → **[docs/index.md](docs/index.md)**
- Did every new rule get a paired test? **Both** isolation test AND aggregation test?
- Is `triggeredRules` array asserted in tests — not just `riskLevel`?
- Did you run `npm test` and confirm all tests are green?
- Are there zero new entries in `package.json` dependencies?
- Does the code still use only `import`/`export` — no `require` anywhere?
