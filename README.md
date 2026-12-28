# Маленькое новогоднее чудо — исправленный проект

Проект включает Vite + React сайт, Telegram Mini App и Telegram-бота с кнопкой запуска.

## Что исправлено

- Добавлена полноценная структура `src/main.tsx`, `src/App.tsx`, `src/style.css`.
- Vite использует `/foranay/` при сборке GitHub Actions для GitHub Pages.
- Добавлен GitHub Actions workflow для автоматической сборки и публикации `dist`.
- Сервер перенесён в `server/index.ts`; команда `npm run server` теперь соответствует структуре.
- Исправлена проверка Telegram `initData`: строка подписи разделяется реальными переводами строки, сравнение хэшей выполняется безопасно, проверяется срок действия и дата из будущего.
- Добавлены CORS, JSON-лимит, `/health`, `/api/session`, обработка ошибок.
- Бот поддерживает `/start`, `/app`, `/help` и отправляет кнопку открытия Mini App.
- Сохранён исходный визуальный стиль; добавлены экраны главной, достижений и подарков.

## 1. Локальный запуск

Нужен Node.js 20 или новее.

```bash
npm install
npm run dev
```

Откройте http://localhost:5173.

Для проверки production-сборки:

```bash
npm run build
npm run preview
```

## 2. Публикация сайта на GitHub Pages

1. Загрузите файлы проекта в репозиторий `foranay` (ветка `main`).
2. Откройте GitHub → Settings → Pages.
3. В разделе Build and deployment выберите **GitHub Actions**.
4. Откройте вкладку Actions и дождитесь успешного выполнения `Deploy Vite site to GitHub Pages`.
5. Сайт будет доступен по адресу https://phobia723-sudo.github.io/foranay/.

GitHub Pages размещает только frontend. Express API и polling Telegram-бота должны работать на отдельном сервере.

## 3. Развёртывание API и бота

Можно использовать Render (файл `render.yaml` уже добавлен) или другой Node.js-хостинг.

1. Создайте Web Service из этого репозитория.
2. Build command: `npm install`.
3. Start command: `npm run server`.
4. Установите переменные окружения:
   - `BOT_TOKEN` — токен от @BotFather (секрет).
   - `PUBLIC_APP_URL` — `https://phobia723-sudo.github.io/foranay/`.
   - `ALLOWED_ORIGINS` — `https://phobia723-sudo.github.io`.
   - `PORT` хостинг задаёт автоматически.
5. После запуска проверьте `https://ВАШ-API/health` — ответ должен содержать `{"ok":true}`.

**Важно:** не публикуйте `BOT_TOKEN`, не добавляйте `.env` в Git и не вставляйте токен в frontend.

## 4. Подключение frontend к API

После развёртывания API нужно указать его URL при сборке frontend. Добавьте GitHub Actions repository variable:

- GitHub → Settings → Secrets and variables → Actions → Variables → New repository variable.
- Name: `VITE_API_URL`.
- Value: полный HTTPS URL API, например `https://foranay-api.onrender.com`.

Workflow уже передаёт `vars.VITE_API_URL` в сборку. После добавления переменной Mini App отправит `Telegram.WebApp.initData` на `/api/session`, а сервер проверит подпись.

## 5. Настройка Telegram

1. Откройте @BotFather и выберите своего бота.
2. Установите домен Mini App через настройки бота (`/setdomain`, если BotFather предлагает этот пункт).
3. Установите Main Mini App URL на `https://phobia723-sudo.github.io/foranay/` через меню настройки Main App.
4. Запустите бота и отправьте ему `/start`.

Бот использует long polling, поэтому для него нужен постоянно работающий Node.js-процесс. Не запускайте несколько экземпляров одного polling-бота с одним токеном одновременно.

## 6. Ограничения текущей версии

- Достижения и открытые подарки сохраняются в `localStorage` браузера/Telegram WebView. Это локальный прогресс: он не синхронизируется между устройствами и не является защищённым серверным хранилищем.
- API проверяет подлинность Telegram-сессии, но пока не хранит прогресс в базе данных.
- Для многопользовательской синхронизации и защиты достижений нужно добавить базу данных и API-операции, привязанные к проверенному Telegram user ID.
- В обычном браузере приложение работает в демонстрационном режиме; проверка Telegram доступна при открытии внутри Telegram.

## Структура

- `src/App.tsx` — интерфейс, навигация, подарки и достижения.
- `src/main.tsx` — точка входа React.
- `src/style.css` — зимний дизайн.
- `server/index.ts` — Express API и Telegram-бот.
- `.github/workflows/deploy.yml` — публикация на GitHub Pages.
- `render.yaml` — шаблон сервиса API для Render.
