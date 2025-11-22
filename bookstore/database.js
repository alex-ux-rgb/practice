const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcrypt');

const dbPath = path.join(__dirname, 'bookstore.db');
const db = new sqlite3.Database(dbPath);

// Инициализация базы данных
function initDatabase() {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            // Таблица пользователей
            db.run(`CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role TEXT DEFAULT 'user',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`, (err) => {
                if (err) reject(err);
            });

            // Таблица книг
            db.run(`CREATE TABLE IF NOT EXISTS books (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                author TEXT NOT NULL,
                category TEXT NOT NULL,
                year INTEGER NOT NULL,
                price REAL NOT NULL,
                rental_price_2weeks REAL NOT NULL,
                rental_price_month REAL NOT NULL,
                rental_price_3months REAL NOT NULL,
                status TEXT DEFAULT 'available',
                available INTEGER DEFAULT 1,
                description TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`, (err) => {
                if (err) reject(err);
            });

            // Таблица аренды
            db.run(`CREATE TABLE IF NOT EXISTS rentals (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                book_id INTEGER NOT NULL,
                rental_type TEXT NOT NULL,
                start_date DATETIME NOT NULL,
                end_date DATETIME NOT NULL,
                status TEXT DEFAULT 'active',
                price_paid REAL NOT NULL,
                reminder_sent INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id),
                FOREIGN KEY (book_id) REFERENCES books(id)
            )`, (err) => {
                if (err) reject(err);
            });

            // Таблица покупок
            db.run(`CREATE TABLE IF NOT EXISTS purchases (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                book_id INTEGER NOT NULL,
                price_paid REAL NOT NULL,
                purchase_date DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id),
                FOREIGN KEY (book_id) REFERENCES books(id)
            )`, (err) => {
                if (err) reject(err);
            });

            // Создание администратора по умолчанию
            const adminPassword = bcrypt.hashSync('admin123', 10);
            db.run(`INSERT OR IGNORE INTO users (username, email, password, role) 
                    VALUES ('admin', 'admin@bookstore.com', ?, 'admin')`, 
                    [adminPassword], (err) => {
                if (err) reject(err);
            });

            // Добавление тестовых книг
            const books = [
                ['Война и мир', 'Лев Толстой', 'Классическая литература', 1869, 1500, 200, 350, 900, 'available', 1, 'Эпический роман о России во времена наполеоновских войн'],
                ['Преступление и наказание', 'Фёдор Достоевский', 'Классическая литература', 1866, 1200, 180, 300, 800, 'available', 1, 'Психологический роман о студенте Раскольникове'],
                ['Мастер и Маргарита', 'Михаил Булгаков', 'Фантастика', 1967, 1100, 170, 280, 750, 'available', 1, 'Мистический роман о дьяволе в Москве'],
                ['1984', 'Джордж Оруэлл', 'Антиутопия', 1949, 1000, 160, 260, 700, 'available', 1, 'Антиутопический роман о тоталитарном обществе'],
                ['Гарри Поттер и философский камень', 'Дж. К. Роулинг', 'Фэнтези', 1997, 800, 120, 200, 550, 'available', 1, 'Первая книга о юном волшебнике'],
                ['Властелин колец', 'Дж. Р. Р. Толкин', 'Фэнтези', 1954, 1300, 190, 320, 850, 'available', 1, 'Эпическая трилогия о Средиземье'],
                ['Анна Каренина', 'Лев Толстой', 'Классическая литература', 1877, 1400, 210, 340, 880, 'available', 1, 'Роман о трагической любви'],
                ['Братья Карамазовы', 'Фёдор Достоевский', 'Классическая литература', 1880, 1250, 185, 310, 820, 'available', 1, 'Философский роман о трёх братьях']
            ];

            const stmt = db.prepare(`INSERT OR IGNORE INTO books 
                (title, author, category, year, price, rental_price_2weeks, rental_price_month, rental_price_3months, status, available, description) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
            
            books.forEach(book => {
                stmt.run(book);
            });
            stmt.finalize((err) => {
                if (err) reject(err);
                else resolve();
            });
        });
    });
}

// Функции для работы с пользователями
function createUser(username, email, password) {
    return new Promise((resolve, reject) => {
        bcrypt.hash(password, 10, (err, hash) => {
            if (err) return reject(err);
            db.run(`INSERT INTO users (username, email, password) VALUES (?, ?, ?)`,
                [username, email, hash], function(err) {
                    if (err) reject(err);
                    else resolve({ id: this.lastID, username, email });
                });
        });
    });
}

function getUserByUsername(username) {
    return new Promise((resolve, reject) => {
        db.get(`SELECT * FROM users WHERE username = ?`, [username], (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
}

// Функции для работы с книгами
function getAllBooks(filters = {}) {
    return new Promise((resolve, reject) => {
        let query = `SELECT * FROM books WHERE 1=1`;
        const params = [];

        if (filters.category) {
            query += ` AND category = ?`;
            params.push(filters.category);
        }
        if (filters.author) {
            query += ` AND author = ?`;
            params.push(filters.author);
        }
        if (filters.year) {
            query += ` AND year = ?`;
            params.push(filters.year);
        }
        if (filters.status) {
            query += ` AND status = ?`;
            params.push(filters.status);
        }

        let orderBy = 'title';
        if (filters.sortBy === 'author') orderBy = 'author';
        else if (filters.sortBy === 'year') orderBy = 'year DESC';
        else if (filters.sortBy === 'category') orderBy = 'category, title';
        
        query += ` ORDER BY ${orderBy}`;

        db.all(query, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
}

function getBookById(id) {
    return new Promise((resolve, reject) => {
        db.get(`SELECT * FROM books WHERE id = ?`, [id], (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
}

function createBook(bookData) {
    return new Promise((resolve, reject) => {
        db.run(`INSERT INTO books (title, author, category, year, price, rental_price_2weeks, rental_price_month, rental_price_3months, status, available, description) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [bookData.title, bookData.author, bookData.category, bookData.year, 
             bookData.price, bookData.rental_price_2weeks, bookData.rental_price_month, 
             bookData.rental_price_3months, bookData.status || 'available', 
             bookData.available !== undefined ? bookData.available : 1, bookData.description || ''],
            function(err) {
                if (err) reject(err);
                else resolve({ id: this.lastID, ...bookData });
            });
    });
}

function updateBook(id, bookData) {
    return new Promise((resolve, reject) => {
        db.run(`UPDATE books SET title = ?, author = ?, category = ?, year = ?, 
                price = ?, rental_price_2weeks = ?, rental_price_month = ?, 
                rental_price_3months = ?, status = ?, available = ?, description = ? 
                WHERE id = ?`,
            [bookData.title, bookData.author, bookData.category, bookData.year,
             bookData.price, bookData.rental_price_2weeks, bookData.rental_price_month,
             bookData.rental_price_3months, bookData.status, bookData.available,
             bookData.description || '', id],
            function(err) {
                if (err) reject(err);
                else resolve({ id, ...bookData });
            });
    });
}

function deleteBook(id) {
    return new Promise((resolve, reject) => {
        db.run(`DELETE FROM books WHERE id = ?`, [id], function(err) {
            if (err) reject(err);
            else resolve({ success: true });
        });
    });
}

function getCategories() {
    return new Promise((resolve, reject) => {
        db.all(`SELECT DISTINCT category FROM books ORDER BY category`, (err, rows) => {
            if (err) reject(err);
            else resolve(rows.map(r => r.category));
        });
    });
}

function getAuthors() {
    return new Promise((resolve, reject) => {
        db.all(`SELECT DISTINCT author FROM books ORDER BY author`, (err, rows) => {
            if (err) reject(err);
            else resolve(rows.map(r => r.author));
        });
    });
}

function getYears() {
    return new Promise((resolve, reject) => {
        db.all(`SELECT DISTINCT year FROM books ORDER BY year DESC`, (err, rows) => {
            if (err) reject(err);
            else resolve(rows.map(r => r.year));
        });
    });
}

// Функции для работы с арендой
function createRental(userId, bookId, rentalType, pricePaid) {
    return new Promise((resolve, reject) => {
        const now = new Date();
        let endDate = new Date();
        
        if (rentalType === '2weeks') {
            endDate.setDate(now.getDate() + 14);
        } else if (rentalType === 'month') {
            endDate.setMonth(now.getMonth() + 1);
        } else if (rentalType === '3months') {
            endDate.setMonth(now.getMonth() + 3);
        }

        db.run(`INSERT INTO rentals (user_id, book_id, rental_type, start_date, end_date, price_paid) 
                VALUES (?, ?, ?, ?, ?, ?)`,
            [userId, bookId, rentalType, now.toISOString(), endDate.toISOString(), pricePaid],
            function(err) {
                if (err) reject(err);
                else resolve({ id: this.lastID });
            });
    });
}

function getUserRentals(userId) {
    return new Promise((resolve, reject) => {
        db.all(`SELECT r.*, b.title, b.author FROM rentals r 
                JOIN books b ON r.book_id = b.id 
                WHERE r.user_id = ? ORDER BY r.end_date`,
            [userId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
    });
}

function getAllRentals() {
    return new Promise((resolve, reject) => {
        db.all(`SELECT r.*, b.title, b.author, u.username FROM rentals r 
                JOIN books b ON r.book_id = b.id 
                JOIN users u ON r.user_id = u.id 
                ORDER BY r.end_date`,
            (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
    });
}

function getExpiringRentals(daysBefore = 3) {
    return new Promise((resolve, reject) => {
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + daysBefore);
        
        db.all(`SELECT r.*, b.title, b.author, u.username, u.email FROM rentals r 
                JOIN books b ON r.book_id = b.id 
                JOIN users u ON r.user_id = u.id 
                WHERE r.status = 'active' 
                AND r.end_date <= ? 
                AND r.reminder_sent = 0
                ORDER BY r.end_date`,
            [futureDate.toISOString()], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
    });
}

function markReminderSent(rentalId) {
    return new Promise((resolve, reject) => {
        db.run(`UPDATE rentals SET reminder_sent = 1 WHERE id = ?`, [rentalId], (err) => {
            if (err) reject(err);
            else resolve({ success: true });
        });
    });
}

// Функции для покупок
function createPurchase(userId, bookId, pricePaid) {
    return new Promise((resolve, reject) => {
        db.run(`INSERT INTO purchases (user_id, book_id, price_paid) VALUES (?, ?, ?)`,
            [userId, bookId, pricePaid], function(err) {
                if (err) reject(err);
                else resolve({ id: this.lastID });
            });
    });
}

module.exports = {
    initDatabase,
    createUser,
    getUserByUsername,
    getAllBooks,
    getBookById,
    createBook,
    updateBook,
    deleteBook,
    getCategories,
    getAuthors,
    getYears,
    createRental,
    getUserRentals,
    getAllRentals,
    getExpiringRentals,
    markReminderSent,
    createPurchase,
    db
};

