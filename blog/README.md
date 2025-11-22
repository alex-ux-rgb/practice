# Blog Application

Полнофункциональное веб-приложение для блога с системой регистрации, постов, подписок, тегов и комментариев.

## Функциональность

✅ Регистрация и вход пользователей  
✅ Создание, редактирование и удаление постов  
✅ Система подписок на пользователей  
✅ Публичные и скрытые посты (только для подписчиков)  
✅ Теги и сортировка по тегам  
✅ Комментарии к постам  
✅ Современный и красивый UI  

## Технологии

- **Backend**: Node.js, Express, SQLite
- **Frontend**: React, React Router
- **Аутентификация**: JWT токены
- **Стилизация**: CSS с градиентами и современным дизайном

## Установка

1. Установите зависимости для backend:
```bash
npm install
```

2. Установите зависимости для frontend:
```bash
cd client
npm install
cd ..
```

Или используйте команду для установки всех зависимостей:
```bash
npm run install-all
```

## Запуск

1. Запустите backend сервер:
```bash
npm start
```
или для разработки с автоперезагрузкой:
```bash
npm run dev
```

2. В другом терминале запустите frontend:
```bash
npm run client
```

3. Откройте браузер и перейдите на http://localhost:3000

## API Endpoints

### Аутентификация
- `POST /api/auth/register` - Регистрация
- `POST /api/auth/login` - Вход

### Посты
- `GET /api/posts` - Получить все доступные посты
- `GET /api/posts/subscriptions` - Посты подписок
- `GET /api/posts/:id` - Получить пост по ID
- `POST /api/posts` - Создать пост
- `PUT /api/posts/:id` - Обновить пост
- `DELETE /api/posts/:id` - Удалить пост
- `GET /api/posts/tags/all` - Получить все теги

### Пользователи
- `GET /api/users` - Получить всех пользователей
- `POST /api/users/:id/subscribe` - Подписаться на пользователя
- `DELETE /api/users/:id/subscribe` - Отписаться от пользователя
- `GET /api/users/subscriptions` - Получить подписки
- `GET /api/users/:id/subscribed` - Проверить подписку

### Комментарии
- `GET /api/comments/post/:postId` - Получить комментарии поста
- `POST /api/comments` - Создать комментарий
- `PUT /api/comments/:id` - Обновить комментарий
- `DELETE /api/comments/:id` - Удалить комментарий

## Дефолтный пользователь

При первом запуске создается пользователь:
- Username: `admin`
- Email: `admin@blog.com`
- Password: `admin123`

## Структура базы данных

- `users` - Пользователи
- `posts` - Посты
- `tags` - Теги
- `post_tags` - Связь постов и тегов
- `subscriptions` - Подписки
- `comments` - Комментарии

