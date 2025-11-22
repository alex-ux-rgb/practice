// Глобальные переменные
let currentUser = null;
let books = [];
let categories = [];
let authors = [];

// Инициализация
document.addEventListener('DOMContentLoaded', async () => {
    await checkAuth();
    if (currentUser && currentUser.role === 'admin') {
        await loadFilters();
        await loadBooks();
        await loadRentals();
        await loadReminders();
        setupEventListeners();
    } else {
        alert('Доступ запрещен. Требуются права администратора.');
        window.location.href = '/';
    }
});

// Проверка авторизации
async function checkAuth() {
    try {
        const response = await fetch('/api/me');
        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
        } else {
            window.location.href = '/';
        }
    } catch (error) {
        console.error('Ошибка проверки авторизации:', error);
        window.location.href = '/';
    }
}

// Загрузка фильтров
async function loadFilters() {
    try {
        const [catsRes, authsRes] = await Promise.all([
            fetch('/api/categories'),
            fetch('/api/authors')
        ]);
        
        categories = await catsRes.json();
        authors = await authsRes.json();
        
        populateSelect('adminCategoryFilter', categories);
    } catch (error) {
        console.error('Ошибка загрузки фильтров:', error);
    }
}

function populateSelect(selectId, options) {
    const select = document.getElementById(selectId);
    options.forEach(option => {
        const optionEl = document.createElement('option');
        optionEl.value = option;
        optionEl.textContent = option;
        select.appendChild(optionEl);
    });
}

// Загрузка книг
async function loadBooks() {
    try {
        const category = document.getElementById('adminCategoryFilter').value;
        const author = document.getElementById('adminAuthorFilter').value;
        
        let url = '/api/admin/books?';
        if (category) url += `category=${encodeURIComponent(category)}&`;
        if (author) url += `author=${encodeURIComponent(author)}&`;
        
        const response = await fetch(url);
        books = await response.json();
        displayBooks();
    } catch (error) {
        console.error('Ошибка загрузки книг:', error);
    }
}

// Отображение книг
function displayBooks() {
    const list = document.getElementById('adminBooksList');
    list.innerHTML = '';
    
    if (books.length === 0) {
        list.innerHTML = '<p>Книги не найдены</p>';
        return;
    }
    
    books.forEach(book => {
        const bookItem = document.createElement('div');
        bookItem.className = 'admin-book-item';
        bookItem.innerHTML = `
            <div class="book-info">
                <h3>${book.title}</h3>
                <p><strong>Автор:</strong> ${book.author}</p>
                <p><strong>Категория:</strong> ${book.category}</p>
                <p><strong>Год:</strong> ${book.year}</p>
                <p><strong>Цена:</strong> ${book.price} ₽</p>
                <p><strong>Статус:</strong> ${book.status}</p>
                <p><strong>Доступность:</strong> ${book.available ? 'Да' : 'Нет'}</p>
            </div>
            <div class="book-actions">
                <button class="btn btn-primary" onclick="editBook(${book.id})">Редактировать</button>
                <button class="btn btn-danger" onclick="deleteBook(${book.id})">Удалить</button>
            </div>
        `;
        list.appendChild(bookItem);
    });
}

// Загрузка аренд
async function loadRentals() {
    try {
        const response = await fetch('/api/admin/rentals');
        const rentals = await response.json();
        displayRentals(rentals);
    } catch (error) {
        console.error('Ошибка загрузки аренд:', error);
    }
}

// Отображение аренд
function displayRentals(rentals) {
    const list = document.getElementById('adminRentalsList');
    list.innerHTML = '';
    
    if (rentals.length === 0) {
        list.innerHTML = '<p>Аренды не найдены</p>';
        return;
    }
    
    rentals.forEach(rental => {
        const endDate = new Date(rental.end_date);
        const daysLeft = Math.ceil((endDate - new Date()) / (1000 * 60 * 60 * 24));
        const statusClass = daysLeft < 0 ? 'expired' : daysLeft < 3 ? 'expiring' : 'active';
        
        const rentalItem = document.createElement('div');
        rentalItem.className = `rental-item ${statusClass}`;
        rentalItem.innerHTML = `
            <h3>${rental.title}</h3>
            <p><strong>Пользователь:</strong> ${rental.username}</p>
            <p><strong>Автор:</strong> ${rental.author}</p>
            <p><strong>Тип аренды:</strong> ${rental.rental_type}</p>
            <p><strong>Начало:</strong> ${new Date(rental.start_date).toLocaleDateString('ru-RU')}</p>
            <p><strong>Окончание:</strong> ${endDate.toLocaleDateString('ru-RU')}</p>
            <p><strong>Осталось дней:</strong> ${daysLeft > 0 ? daysLeft : 'Просрочено'}</p>
            <p><strong>Статус:</strong> ${rental.status}</p>
            <p><strong>Цена:</strong> ${rental.price_paid} ₽</p>
        `;
        list.appendChild(rentalItem);
    });
}

// Загрузка напоминаний
async function loadReminders() {
    try {
        const response = await fetch('/api/admin/expiring-rentals');
        const rentals = await response.json();
        displayReminders(rentals);
    } catch (error) {
        console.error('Ошибка загрузки напоминаний:', error);
    }
}

// Отображение напоминаний
function displayReminders(rentals) {
    const list = document.getElementById('remindersList');
    list.innerHTML = '';
    
    if (rentals.length === 0) {
        list.innerHTML = '<p>Нет аренд, требующих напоминаний</p>';
        return;
    }
    
    rentals.forEach(rental => {
        const endDate = new Date(rental.end_date);
        const daysLeft = Math.ceil((endDate - new Date()) / (1000 * 60 * 60 * 24));
        
        const reminderItem = document.createElement('div');
        reminderItem.className = 'reminder-item';
        reminderItem.innerHTML = `
            <h3>${rental.title}</h3>
            <p><strong>Пользователь:</strong> ${rental.username} (${rental.email})</p>
            <p><strong>Автор:</strong> ${rental.author}</p>
            <p><strong>Окончание аренды:</strong> ${endDate.toLocaleDateString('ru-RU')}</p>
            <p><strong>Осталось дней:</strong> ${daysLeft}</p>
        `;
        list.appendChild(reminderItem);
    });
}

// Настройка обработчиков событий
function setupEventListeners() {
    // Вкладки
    document.getElementById('booksTab').addEventListener('click', () => switchTab('books'));
    document.getElementById('rentalsTab').addEventListener('click', () => switchTab('rentals'));
    document.getElementById('remindersTab').addEventListener('click', () => switchTab('reminders'));
    
    // Книги
    document.getElementById('addBookBtn').addEventListener('click', () => openBookForm());
    document.getElementById('adminApplyFilters').addEventListener('click', loadBooks);
    document.getElementById('adminResetFilters').addEventListener('click', resetFilters);
    
    // Форма книги
    document.getElementById('bookForm').addEventListener('submit', saveBook);
    
    // Напоминания
    document.getElementById('sendRemindersBtn').addEventListener('click', sendReminders);
    
    // Модальные окна
    setupModalListeners();
}

// Переключение вкладок
function switchTab(tab) {
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    
    if (tab === 'books') {
        document.getElementById('booksPanel').classList.add('active');
        document.getElementById('booksTab').classList.add('active');
        loadBooks();
    } else if (tab === 'rentals') {
        document.getElementById('rentalsPanel').classList.add('active');
        document.getElementById('rentalsTab').classList.add('active');
        loadRentals();
    } else if (tab === 'reminders') {
        document.getElementById('remindersPanel').classList.add('active');
        document.getElementById('remindersTab').classList.add('active');
        loadReminders();
    }
}

// Сброс фильтров
function resetFilters() {
    document.getElementById('adminCategoryFilter').value = '';
    document.getElementById('adminAuthorFilter').value = '';
    loadBooks();
}

// Открыть форму книги
function openBookForm(bookId = null) {
    const modal = document.getElementById('bookFormModal');
    const title = document.getElementById('bookFormTitle');
    const form = document.getElementById('bookForm');
    
    if (bookId) {
        title.textContent = 'Редактировать книгу';
        const book = books.find(b => b.id === bookId);
        if (book) {
            document.getElementById('bookId').value = book.id;
            document.getElementById('bookTitle').value = book.title;
            document.getElementById('bookAuthor').value = book.author;
            document.getElementById('bookCategory').value = book.category;
            document.getElementById('bookYear').value = book.year;
            document.getElementById('bookPrice').value = book.price;
            document.getElementById('bookRental2weeks').value = book.rental_price_2weeks;
            document.getElementById('bookRentalMonth').value = book.rental_price_month;
            document.getElementById('bookRental3months').value = book.rental_price_3months;
            document.getElementById('bookStatus').value = book.status;
            document.getElementById('bookAvailable').value = book.available;
            document.getElementById('bookDescription').value = book.description || '';
        }
    } else {
        title.textContent = 'Добавить книгу';
        form.reset();
        document.getElementById('bookId').value = '';
    }
    
    modal.style.display = 'block';
}

// Редактировать книгу
function editBook(bookId) {
    openBookForm(bookId);
}

// Удалить книгу
async function deleteBook(bookId) {
    if (!confirm('Вы уверены, что хотите удалить эту книгу?')) return;
    
    try {
        const response = await fetch(`/api/admin/books/${bookId}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        if (data.success) {
            alert('Книга удалена');
            loadBooks();
        } else {
            alert(data.error || 'Ошибка удаления');
        }
    } catch (error) {
        alert('Ошибка: ' + error.message);
    }
}

// Сохранить книгу
async function saveBook(e) {
    e.preventDefault();
    
    const bookData = {
        title: document.getElementById('bookTitle').value,
        author: document.getElementById('bookAuthor').value,
        category: document.getElementById('bookCategory').value,
        year: parseInt(document.getElementById('bookYear').value),
        price: parseFloat(document.getElementById('bookPrice').value),
        rental_price_2weeks: parseFloat(document.getElementById('bookRental2weeks').value),
        rental_price_month: parseFloat(document.getElementById('bookRentalMonth').value),
        rental_price_3months: parseFloat(document.getElementById('bookRental3months').value),
        status: document.getElementById('bookStatus').value,
        available: parseInt(document.getElementById('bookAvailable').value),
        description: document.getElementById('bookDescription').value
    };
    
    const bookId = document.getElementById('bookId').value;
    
    try {
        const url = bookId ? `/api/admin/books/${bookId}` : '/api/admin/books';
        const method = bookId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bookData)
        });
        
        const data = await response.json();
        if (data.success) {
            alert(bookId ? 'Книга обновлена' : 'Книга добавлена');
            document.getElementById('bookFormModal').style.display = 'none';
            loadBooks();
        } else {
            alert(data.error || 'Ошибка сохранения');
        }
    } catch (error) {
        alert('Ошибка: ' + error.message);
    }
}

// Отправить напоминания
async function sendReminders() {
    if (!confirm('Отправить напоминания всем пользователям с истекающей арендой?')) return;
    
    try {
        const response = await fetch('/api/admin/send-reminders', {
            method: 'POST'
        });
        const data = await response.json();
        if (data.success) {
            alert(`Отправлено ${data.remindersSent} напоминаний`);
            loadReminders();
        } else {
            alert(data.error || 'Ошибка отправки');
        }
    } catch (error) {
        alert('Ошибка: ' + error.message);
    }
}

// Настройка модальных окон
function setupModalListeners() {
    const modal = document.getElementById('bookFormModal');
    const close = modal.querySelector('.close');
    
    close.addEventListener('click', () => {
        modal.style.display = 'none';
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
}

