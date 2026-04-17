# Architecture — fraud-rules-checker

## Domain context

In real anti-fraud systems, a deterministic rule engine is the **first layer** — fast, auditable, zero-latency. ML models come after, on top of its output. This project intentionally represents only that first layer. Do not add probabilistic scoring or model inference.

## Audience

Course participants range from absolute beginners to senior engineers.
- **Beginners** must understand the task in 30 seconds
- **Seniors** find depth in the Rule Engine pattern: pure functions, weight-based aggregation, extensibility via addition not modification

## File structure

```
antifrod/
├── CLAUDE.md
├── TASK.md
├── docs/
│   ├── index.md          ← documentation index (start here)
│   └── architecture.md   ← this file
└── src/
    ├── checker.js        ← rule definitions + checkTransaction()
    └── checker.test.js   ← all tests, one describe block per rule
```

## Data shapes

### Input — `Transaction`

```js
{
  id: string,            // unique transaction identifier
  amount: number,        // amount in rubles
  hour: number,          // hour of operation (0–23)
  country: string,       // two-letter country code ("RU", "DE", "CN")
  userCountry: string,   // country of user registration
  isNewDevice: boolean,  // whether performed from a new device
}
```

### Output — `CheckResult`

```js
{
  transactionId: string,
  riskLevel: "LOW" | "MEDIUM" | "HIGH",
  triggeredRules: string[],   // names of triggered rules
}
```

## Rule contract

Every rule is a plain function — no classes, no closures over external state:

```js
// signature
(tx: Transaction) => { name: string, weight: 'HIGH' | 'MEDIUM', triggered: boolean }
```

## Rules table

| ID | Name | Condition | Weight |
|----|------|-----------|--------|
| R1 | `LARGE_AMOUNT` | `amount > 100_000` | HIGH |
| R2 | `NIGHT_OPERATION` | `hour < 6 \|\| hour > 23` | MEDIUM |
| R3 | `FOREIGN_COUNTRY` | `country !== userCountry` | MEDIUM |
| R4 | `NEW_DEVICE` | `isNewDevice === true` | MEDIUM |

## Risk aggregation logic

```
any HIGH weight triggered           → riskLevel = "HIGH"
two or more MEDIUM weight triggered → riskLevel = "HIGH"
exactly one MEDIUM weight triggered → riskLevel = "MEDIUM"
zero rules triggered                → riskLevel = "LOW"
```

This logic lives exclusively in `checkTransaction()` — rules do not compute the final level.
