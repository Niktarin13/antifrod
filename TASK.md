# Task: Fraud Risk Checker

## Контекст и мотивация

Финтех-компании ежедневно обрабатывают миллионы транзакций.
Простейший способ отловить подозрительные операции — набор детерминированных правил,
каждое из которых выдаёт флаг риска. Это классический **Rule Engine** — первый слой
антифрод-системы перед ML-моделями.

Мы выбрали эту задачу для первого занятия по трём причинам:

1. **Домен понятен сразу** — все понимают, что значит «подозрительная транзакция»
2. **Легко расширять** — добавить новое правило = одна функция + один тест
3. **Хорошо иллюстрирует агентский воркфлоу** — Claude Code пишет правило и тест за вас

---

## Описание системы

### Входные данные

Объект транзакции `Transaction`:

```ts
{
  id: string,            // уникальный идентификатор транзакции
  amount: number,        // сумма в рублях
  hour: number,          // час совершения (0–23)
  country: string,       // двухбуквенный код страны ("RU", "DE", "CN", ...)
  userCountry: string,   // страна регистрации пользователя
  isNewDevice: boolean,  // совершена ли с нового устройства
}
```

### Выходные данные

Объект результата `CheckResult`:

```ts
{
  transactionId: string,
  riskLevel: "LOW" | "MEDIUM" | "HIGH",
  triggeredRules: string[],   // список сорабатавших правил
}
```

---

## Правила (Rules)

| ID | Название | Условие | Вес риска |
|----|----------|---------|-----------|
| R1 | `LARGE_AMOUNT` | `amount > 100_000` | HIGH |
| R2 | `NIGHT_OPERATION` | `hour < 6 \|\| hour > 23` | MEDIUM |
| R3 | `FOREIGN_COUNTRY` | `country !== userCountry` | MEDIUM |
| R4 | `NEW_DEVICE` | `isNewDevice === true` | MEDIUM |

### Логика итогового уровня риска

- Любое правило с весом **HIGH** → итог `HIGH`
- Два и более правил с весом **MEDIUM** → итог `HIGH`
- Одно правило с весом **MEDIUM** → итог `MEDIUM`
- Нет сработавших правил → итог `LOW`

---

## Задача на занятии

### Что уже сделано (стартовый код)

- `src/checker.js` — движок правил (R1–R3)
- `src/checker.test.js` — тесты на существующие правила

### Что нужно добавить

Реализовать правило **R4 `NEW_DEVICE`** и покрыть его тестами.

#### Acceptance criteria

- [ ] Функция `checkTransaction(tx)` возвращает `HIGH` если сработал R1
- [ ] Возвращает `HIGH` если одновременно сработали R2 + R3
- [ ] Возвращает `HIGH` если одновременно сработали R2 + R4 (новое)
- [ ] Возвращает `MEDIUM` если сработал только R4 (новое)
- [ ] `triggeredRules` содержит `"NEW_DEVICE"` когда `isNewDevice=true` (новое)
- [ ] Все существующие тесты продолжают проходить

---

## Пример использования

```js
import { checkTransaction } from './src/checker.js';

const result = checkTransaction({
  id: 'txn_001',
  amount: 5000,
  hour: 3,
  country: 'CN',
  userCountry: 'RU',
  isNewDevice: true,
});

// {
//   transactionId: 'txn_001',
//   riskLevel: 'HIGH',
//   triggeredRules: ['NIGHT_OPERATION', 'FOREIGN_COUNTRY', 'NEW_DEVICE']
// }
```

---

## Технические требования

- Runtime: **Node.js >= 18**, ES Modules (`"type": "module"` в `package.json`)
- Тесты: **Node.js built-in test runner** (`node:test`) — zero dependencies
- Запуск тестов: `npm test`
- Линтер: нет (намеренно, чтобы не усложнять setup)
- Файловая структура:

```
antifrod/
├── TASK.md            ← этот файл
├── CLAUDE.md          ← инструкции для Claude Code
├── package.json
└── src/
    ├── checker.js
    └── checker.test.js
```

---

## Workflow занятия

```
1. git clone / git init
2. Прочитать TASK.md + CLAUDE.md
3. Открыть Claude Code
4. Попросить реализовать R4 и тесты
5. npm test → все зелёные
6. git add . && git commit -m "feat: add NEW_DEVICE rule (R4)"
7. git push + открыть PR на GitHub
8. Ревью PR: approve или request changes
```
