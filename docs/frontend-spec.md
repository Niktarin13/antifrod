# Open Spec — Frontend для fraud-rules-checker

## 1. Контекст и мотивация

`checker.js` — это чистый движок правил. Он работает, тесты зелёные, но его невозможно
"потрогать руками" без консоли. Фронтенд решает одну задачу: **сделать Rule Engine видимым**.

Целевая аудитория та же, что у бэкенда — участники курса. Фронтенд должен:
- Показать, как данные транзакции влияют на результат
- Дать интерактивный "playground" без единой строки в консоли
- Оставаться таким же простым, как сам `checker.js`

---

## 2. Принципы (не нарушать)

| Принцип | Почему |
|---------|--------|
| Zero dependencies | Философия проекта — нет npm install, нет сборки |
| Vanilla HTML + JS | Бандлер не нужен: `checker.js` — чистый ES Module |
| `checker.js` не трогаем | Фронтенд — надстройка, не рефактор |
| Один экран | Курсовая демка, не продакшн-дашборд |

---

## 3. Файловая структура

```
antifrod/
├── index.html          ← точка входа, открывается в браузере напрямую
├── ui/
│   ├── app.js          ← логика формы, вызывает checkTransaction()
│   └── styles.css      ← минимальный стиль
└── src/
    ├── checker.js      ← не трогаем
    └── checker.test.js ← не трогаем
```

`index.html` подключает `ui/app.js` через `<script type="module">`.
`app.js` импортирует `checkTransaction` из `../src/checker.js` напрямую.

> Никакого сервера не нужно — файл открывается через `file://` или `npx serve .`

---

## 4. UX — что видит пользователь

### 4.1 Макет (схема)

```
┌─────────────────────────────────────────────┐
│  🔍  Fraud Risk Checker                      │
├─────────────────────────────────────────────┤
│                                             │
│  Сумма (₽)        [ 150000        ]         │
│  Час операции     [ 3             ]         │
│  Страна           [ CN            ]         │
│  Страна клиента   [ RU            ]         │
│  Новое устройство [ ✓ ]                     │
│                                             │
│           [ Проверить транзакцию ]          │
│                                             │
├─────────────────────────────────────────────┤
│  Уровень риска:  ██ HIGH                    │
│                                             │
│  Сработали правила:                         │
│   • LARGE_AMOUNT                            │
│   • NIGHT_OPERATION                         │
│   • FOREIGN_COUNTRY                         │
│   • NEW_DEVICE                              │
└─────────────────────────────────────────────┘
```

### 4.2 Поля формы

| Поле | Тип input | Значение по умолчанию | Ограничения |
|------|-----------|-----------------------|-------------|
| `amount` | `number` | `1000` | min=0 |
| `hour` | `number` | `12` | min=0, max=23 |
| `country` | `text` | `RU` | maxlength=2, uppercase |
| `userCountry` | `text` | `RU` | maxlength=2, uppercase |
| `isNewDevice` | `checkbox` | unchecked | — |

Значения по умолчанию = `BASE_TX` из тестов (безопасная транзакция → результат `LOW`).

### 4.3 Результат

Блок результата скрыт до первого нажатия кнопки.

После нажатия:
- **Бейдж уровня риска** с цветом:
  - `LOW` → зелёный (`#22c55e`)
  - `MEDIUM` → жёлтый (`#f59e0b`)
  - `HIGH` → красный (`#ef4444`)
- **Список сработавших правил** — каждое правило отдельной строкой
- Если правила не сработали — текст "Нет сработавших правил"

---

## 5. Технические требования

- **Нет сборки** — `index.html` открывается напрямую или через `npx serve .`
- **ES Modules** — `app.js` использует `import { checkTransaction } from '../src/checker.js'`
- **Нет fetch / async** — `checkTransaction` синхронная, вызов прямой
- **Нет фреймворков** — только `document.querySelector`, `addEventListener`
- **`id` транзакции** — генерируется в `app.js` как `'txn_' + Date.now()`

---

## 6. Acceptance criteria

- [ ] `index.html` открывается в браузере без ошибок в консоли
- [ ] Форма содержит все 5 полей с корректными значениями по умолчанию (`BASE_TX`)
- [ ] Нажатие кнопки вызывает `checkTransaction()` с данными из формы
- [ ] Блок результата отображается после первого нажатия (до этого скрыт)
- [ ] Уровень риска отображается с правильным цветом (`LOW`/`MEDIUM`/`HIGH`)
- [ ] Список `triggeredRules` отображается корректно
- [ ] При `BASE_TX` (дефолтные значения) результат — `LOW`, список пустой
- [ ] `checker.js` не изменён (проверяется `npm test` — все тесты зелёные)
- [ ] В `package.json` нет новых зависимостей

---

## 7. Out of scope (не делаем)

- Валидация полей с UX-ошибками (достаточно HTML `required` / `min/max`)
- История проверок
- Анимации и transitions
- Адаптивность под мобильные
- Тёмная тема
- Тесты для UI-слоя

---

## 8. Workflow реализации

```
1. Создать index.html — базовая HTML-структура с формой
2. Создать ui/styles.css — цвета бейджей, базовый layout
3. Создать ui/app.js — import checker, обработчик submit, рендер результата
4. Открыть в браузере, проверить BASE_TX → LOW
5. Проверить кейсы: amount=150000 → HIGH, hour=3 → MEDIUM
6. npm test — убедиться, что бэкенд-тесты зелёные
7. git add index.html ui/ && git commit -m "feat: add web UI playground"
```

---

## 9. Пример кода точки входа (`ui/app.js`)

```js
import { checkTransaction } from '../src/checker.js';

const form = document.querySelector('#tx-form');
const resultEl = document.querySelector('#result');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(form);

  const tx = {
    id: 'txn_' + Date.now(),
    amount: Number(data.get('amount')),
    hour: Number(data.get('hour')),
    country: data.get('country').toUpperCase(),
    userCountry: data.get('userCountry').toUpperCase(),
    isNewDevice: data.get('isNewDevice') === 'on',
  };

  const result = checkTransaction(tx);
  renderResult(result);
});

function renderResult({ riskLevel, triggeredRules }) {
  // рендер бейджа и списка правил
}
```
