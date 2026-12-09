# Telegram Clone · Vue 3

Учебный мессенджер для bonus task по JS Framework Vue. Бэкенд — [MockAPI.io](https://mockapi.io/projects).

## Настройка MockAPI

1. Создайте проект на https://mockapi.io/projects.
2. Создайте ресурс **users** со схемой:
   - `name` — String, `email` — String, `password` — String
   - `token` — Faker → `git.commitSha` (токен генерирует сервер при регистрации)
3. Создайте ресурс **chats** со схемой:
   - `userId` — String, `name` — String, `color` — String, `status` — String, `kind` — String
   - `unread` — Number, `lastMessage` — String, `updatedAt` — String, `messages` — Array
4. У обоих ресурсов удалите сгенерированные записи (count = 0).
5. Скопируйте адрес API проекта в файл `.env`:

```
VITE_API_URL=https://<id>.mockapi.io/api/v1
```

## Запуск

```sh
npm install
npm run dev
```

Открыть http://127.0.0.1:5173, зарегистрироваться и войти.

## Возможности

- Регистрация, вход и выход; токен создаёт MockAPI, клиент сохраняет его в localStorage.
- Защита маршрутов через Vue Router; при загрузке токен проверяется запросом к MockAPI.
- Список чатов, поиск по названию, фильтр непрочитанных, счётчики.
- Отправка сообщений и получение автоответов в чате **Vue Assistant**.
- Новому пользователю создаются стартовые чаты; история хранится на MockAPI.
- Enter отправляет сообщение, Shift+Enter добавляет новую строку.

## Стек и архитектура

Vue 3 (Composition API), Vue Router, Pinia, Ant Design Vue, Vite, MockAPI.io.

```text
src/
  actions/api.js             # HTTP-запросы к MockAPI (usersApi, chatsApi)
  assets/main.css            # Стили
  components/                # UserAvatar, ChatListItem, MessageBubble, ChatWindow
  composables/               # useChat, useTime
  router/index.js            # Маршруты и защита авторизации
  store/                     # Pinia: auth, chats
  views/                     # LoginView, ChatView
  App.vue
```

## Ограничения

Бесплатный тариф MockAPI даёт мало ресурсов, поэтому сообщения хранятся массивом внутри чата. MockAPI — это mock-сервис: пароль хранится открытым текстом, а проверка пароля и токена выполняется на клиенте. Для учебного проекта это допустимо, для реального приложения — нет.
