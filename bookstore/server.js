const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
const bcrypt = require('bcrypt');
const db = require('./database');

const app = express();
const PORT = 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

app.use(session({
    secret: 'bookstore-secret-key-2024',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 часа
}));

// Middleware для проверки аутентификации
function requireAuth(req, res, next) {
    if (req.session.user) {
        next();
    } else {
        res.status(401).json({ error: 'Требуется авторизация' });
    }
}

function requireAdmin(req, res, next) {
    if (req.session.user && req.session.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ error: 'Требуются права администратора' });
    }
}

// Инициализация базы данных
db.initDatabase().then(() => {
    console.log('База данных инициализирована');
}).catch(err => {
    console.error('Ошибка инициализации БД:', err);
});

// Статические файлы
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// API: Аутентификация
app.post('/api/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Все поля обязательны' });
        }
        const user = await db.createUser(username, email, password);
        res.json({ success: true, user: { id: user.id, username: user.username } });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await db.getUserByUsername(username);
        
        if (!user) {
            return res.status(401).json({ error: 'Неверное имя пользователя или пароль' });
        }
        
        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.status(401).json({ error: 'Неверное имя пользователя или пароль' });
        }
        
        req.session.user = { id: user.id, username: user.username, role: user.role };
        res.json({ success: true, user: { id: user.id, username: user.username, role: user.role } });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

app.get('/api/me', (req, res) => {
    if (req.session.user) {
        res.json({ user: req.session.user });
    } else {
        res.status(401).json({ error: 'Не авторизован' });
    }
});

// API: Книги (публичные)
app.get('/api/books', async (req, res) => {
    try {
        const filters = {
            category: req.query.category,
            author: req.query.author,
            year: req.query.year ? parseInt(req.query.year) : null,
            sortBy: req.query.sortBy || 'title',
            status: 'available'
        };
        const books = await db.getAllBooks(filters);
        res.json(books);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/books/:id', async (req, res) => {
    try {
        const book = await db.getBookById(req.params.id);
        if (!book) {
            return res.status(404).json({ error: 'Книга не найдена' });
        }
        res.json(book);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/categories', async (req, res) => {
    try {
        const categories = await db.getCategories();
        res.json(categories);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/authors', async (req, res) => {
    try {
        const authors = await db.getAuthors();
        res.json(authors);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/years', async (req, res) => {
    try {
        const years = await db.getYears();
        res.json(years);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API: Покупка и аренда (требуется авторизация)
app.post('/api/purchase', requireAuth, async (req, res) => {
    try {
        const { bookId } = req.body;
        const book = await db.getBookById(bookId);
        
        if (!book) {
            return res.status(404).json({ error: 'Книга не найдена' });
        }
        
        if (book.available === 0) {
            return res.status(400).json({ error: 'Книга недоступна' });
        }
        
        await db.createPurchase(req.session.user.id, bookId, book.price);
        res.json({ success: true, message: 'Книга успешно куплена' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/rent', requireAuth, async (req, res) => {
    try {
        const { bookId, rentalType } = req.body;
        
        if (!['2weeks', 'month', '3months'].includes(rentalType)) {
            return res.status(400).json({ error: 'Неверный тип аренды' });
        }
        
        const book = await db.getBookById(bookId);
        if (!book) {
            return res.status(404).json({ error: 'Книга не найдена' });
        }
        
        if (book.available === 0) {
            return res.status(400).json({ error: 'Книга недоступна' });
        }
        
        let price = 0;
        if (rentalType === '2weeks') price = book.rental_price_2weeks;
        else if (rentalType === 'month') price = book.rental_price_month;
        else if (rentalType === '3months') price = book.rental_price_3months;
        
        await db.createRental(req.session.user.id, bookId, rentalType, price);
        res.json({ success: true, message: 'Книга успешно арендована' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/my-rentals', requireAuth, async (req, res) => {
    try {
        const rentals = await db.getUserRentals(req.session.user.id);
        res.json(rentals);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API: Администратор - управление книгами
app.get('/api/admin/books', requireAdmin, async (req, res) => {
    try {
        const filters = {
            category: req.query.category,
            author: req.query.author,
            year: req.query.year ? parseInt(req.query.year) : null,
            sortBy: req.query.sortBy || 'title'
        };
        const books = await db.getAllBooks(filters);
        res.json(books);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/admin/books', requireAdmin, async (req, res) => {
    try {
        const bookData = req.body;
        const book = await db.createBook(bookData);
        res.json({ success: true, book });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/api/admin/books/:id', requireAdmin, async (req, res) => {
    try {
        const bookData = req.body;
        const book = await db.updateBook(req.params.id, bookData);
        res.json({ success: true, book });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.delete('/api/admin/books/:id', requireAdmin, async (req, res) => {
    try {
        await db.deleteBook(req.params.id);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// API: Администратор - управление арендой
app.get('/api/admin/rentals', requireAdmin, async (req, res) => {
    try {
        const rentals = await db.getAllRentals();
        res.json(rentals);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/admin/expiring-rentals', requireAdmin, async (req, res) => {
    try {
        const rentals = await db.getExpiringRentals(3);
        res.json(rentals);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/admin/send-reminders', requireAdmin, async (req, res) => {
    try {
        const expiringRentals = await db.getExpiringRentals(3);
        const reminders = [];
        
        for (const rental of expiringRentals) {
            // В реальном приложении здесь была бы отправка email
            // Для демонстрации просто помечаем как отправленное
            await db.markReminderSent(rental.id);
            reminders.push({
                rentalId: rental.id,
                user: rental.username,
                email: rental.email,
                book: rental.title,
                endDate: rental.end_date
            });
        }
        
        res.json({ success: true, remindersSent: reminders.length, reminders });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Запуск сервера
app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});

// Автоматическая проверка и отправка напоминаний каждые 24 часа
setInterval(async () => {
    try {
        const expiringRentals = await db.getExpiringRentals(3);
        for (const rental of expiringRentals) {
            console.log(`Напоминание: ${rental.username} - аренда "${rental.title}" заканчивается ${rental.end_date}`);
            await db.markReminderSent(rental.id);
            // В реальном приложении здесь была бы отправка email
        }
    } catch (error) {
        console.error('Ошибка при отправке напоминаний:', error);
    }
}, 24 * 60 * 60 * 1000); // Каждые 24 часа

