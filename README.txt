STARLIGHT 2.0 — Python edition
===============================

Что внутри
----------
- app.py — Python backend на Flask.
- index.html — интерфейс игры, анимация и пять миров.
- requirements.txt — зависимости.
- starlight.sqlite3 — база данных, создаётся автоматически при первом запуске.

Локальный запуск
----------------
1. Установите Python 3.10 или новее.
2. Откройте терминал в папке проекта.
3. Создайте виртуальное окружение (необязательно, но рекомендуется):

   python -m venv .venv

   Windows:
   .venv\Scripts\activate

   macOS / Linux:
   source .venv/bin/activate

4. Установите зависимости:

   pip install -r requirements.txt

5. Запустите сервер:

   python app.py

6. Откройте http://127.0.0.1:8000

Проверка API:
   http://127.0.0.1:8000/api/health

Telegram Mini App
-----------------
Для привязки сохранений к реальному Telegram-пользователю сервер проверяет
подпись Telegram initData. Перед публикацией задайте переменную окружения:

   TELEGRAM_BOT_TOKEN=токен_бота

Не помещайте токен бота в index.html и не публикуйте его в GitHub.

Для production запускайте приложение через Gunicorn, например:

   gunicorn --bind 0.0.0.0:8000 app:app

Важно
-----
- В Telegram серверные сохранения привязываются к Telegram ID только если
  задан TELEGRAM_BOT_TOKEN и initData успешно прошёл проверку.
- В локальном предпросмотре используется гостевой идентификатор браузера.
- При недоступности сервера игра сохраняет прогресс в localStorage браузера.
- Это веб-приложение с Python backend, а не Pygame-программа: Telegram Mini Apps
  отображают интерфейс через webview, поэтому HTML/JavaScript необходимы.
- Сюрприз для Ани можно изменить в index.html в объекте SECRET_SURPRISE.
