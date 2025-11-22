// Глобальные переменные
let currentUser = null;
let books = [];
let categories = [];
let authors = [];
let years = [];

// Инициализация
document.addEventListener('DOMContentLoaded', async () => {
    await checkAuth();
    await loadFilters();
    await loadBooks();
    setupEventListeners();
});

// Проверка авторизации
async function checkAuth() {
    try {
        const response = await fetch('/api/me');
        if (response.ok) {
            const data = await response.json();
            currentUser = data.user;
            showUserSection();
        } else {
            showAuthSection();
        }
    } catch (error) {
        console.error('Ошибка проверки авторизации:', error);
        showAuthSection();
    }
}

// Показать секцию авторизации
function showAuthSection() {
    document.getElementById('authSection').style.display = 'block';
    document.getElementById('userSection').style.display = 'none';
    currentUser = null;
}

// Показать секцию пользователя
function showUserSection() {
    document.getElementById('authSection').style.display = 'none';
    document.getElementById('userSection').style.display = 'block';
    document.getElementById('userName').textContent = `Привет, ${currentUser.username}!`;
}

// Загрузка фильтров
async function loadFilters() {
    try {
        const [catsRes, authsRes, yearsRes] = await Promise.all([
            fetch('/api/categories'),
            fetch('/api/authors'),
            fetch('/api/years')
        ]);
        
        categories = await catsRes.json();
        authors = await authsRes.json();
        years = await yearsRes.json();
        
        populateSelect('categoryFilter', categories);
        populateSelect('authorFilter', authors);
        populateSelect('yearFilter', years);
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
        const category = document.getElementById('categoryFilter').value;
        const author = document.getElementById('authorFilter').value;
        const year = document.getElementById('yearFilter').value;
        const sortBy = document.getElementById('sortBy').value;
        
        let url = '/api/books?';
        if (category) url += `category=${encodeURIComponent(category)}&`;
        if (author) url += `author=${encodeURIComponent(author)}&`;
        if (year) url += `year=${year}&`;
        url += `sortBy=${sortBy}`;
        
        const response = await fetch(url);
        books = await response.json();
        displayBooks();
    } catch (error) {
        console.error('Ошибка загрузки книг:', error);
    }
}

// Отображение книг
function displayBooks() {
    const grid = document.getElementById('booksGrid');
    grid.innerHTML = '';
    
    if (books.length === 0) {
        grid.innerHTML = '<p class="no-books">Книги не найдены</p>';
        return;
    }
    
    books.forEach(book => {
        const bookCard = document.createElement('div');
        bookCard.className = 'book-card';
        bookCard.innerHTML = `
            <div class="book-cover">📖</div>
            <h3>${book.title}</h3>
            <p class="book-author">${book.author}</p>
            <p class="book-category">${book.category}</p>
            <p class="book-year">${book.year} год</p>
            <p class="book-price">${book.price} ₽</p>
            <button class="btn btn-primary view-book" data-id="${book.id}">Подробнее</button>
        `;
        grid.appendChild(bookCard);
    });
}

// Настройка обработчиков событий
function setupEventListeners() {
    // Авторизация
    document.getElementById('loginBtn').addEventListener('click', () => openAuthModal('login'));
    document.getElementById('registerBtn').addEventListener('click', () => openAuthModal('register'));
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('myRentalsBtn').addEventListener('click', showMyRentals);
    
    // Фильтры
    document.getElementById('applyFilters').addEventListener('click', loadBooks);
    document.getElementById('resetFilters').addEventListener('click', resetFilters);
    
    // Модальные окна
    setupModalListeners();
    
    // Клики по книгам
    document.getElementById('booksGrid').addEventListener('click', (e) => {
        if (e.target.classList.contains('view-book')) {
            const bookId = e.target.getAttribute('data-id');
            showBookDetails(bookId);
        }
    });
}

// Модальное окно авторизации
function openAuthModal(type) {
    const modal = document.getElementById('authModal');
    const title = document.getElementById('modalTitle');
    const emailField = document.getElementById('emailField');
    const form = document.getElementById('authForm');
    
    if (type === 'login') {
        title.textContent = 'Вход';
        emailField.style.display = 'none';
    } else {
        title.textContent = 'Регистрация';
        emailField.style.display = 'block';
    }
    
    modal.style.display = 'block';
    
    form.onsubmit = async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const email = document.getElementById('email').value;
        
        try {
            if (type === 'login') {
                const response = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                const data = await response.json();
                if (data.success) {
                    currentUser = data.user;
                    showUserSection();
                    modal.style.display = 'none';
                    form.reset();
                } else {
                    alert(data.error || 'Ошибка входа');
                }
            } else {
                const response = await fetch('/api/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, email, password })
                });
                const data = await response.json();
                if (data.success) {
                    alert('Регистрация успешна! Теперь войдите.');
                    openAuthModal('login');
                } else {
                    alert(data.error || 'Ошибка регистрации');
                }
            }
        } catch (error) {
            alert('Ошибка: ' + error.message);
        }
    };
}

// Выход
async function logout() {
    try {
        await fetch('/api/logout', { method: 'POST' });
        currentUser = null;
        showAuthSection();
    } catch (error) {
        console.error('Ошибка выхода:', error);
    }
}

// Сброс фильтров
function resetFilters() {
    document.getElementById('categoryFilter').value = '';
    document.getElementById('authorFilter').value = '';
    document.getElementById('yearFilter').value = '';
    document.getElementById('sortBy').value = 'title';
    loadBooks();
}

// Показать детали книги
async function showBookDetails(bookId) {
    try {
        const response = await fetch(`/api/books/${bookId}`);
        const book = await response.json();
        
        const modal = document.getElementById('bookModal');
        const details = document.getElementById('bookDetails');
        
        details.innerHTML = `
            <h2>${book.title}</h2>
            <p><strong>Автор:</strong> ${book.author}</p>
            <p><strong>Категория:</strong> ${book.category}</p>
            <p><strong>Год:</strong> ${book.year}</p>
            <p><strong>Описание:</strong> ${book.description || 'Нет описания'}</p>
            <div class="pricing">
                <h3>Цены:</h3>
                <p><strong>Покупка:</strong> ${book.price} ₽</p>
                <p><strong>Аренда на 2 недели:</strong> ${book.rental_price_2weeks} ₽</p>
                <p><strong>Аренда на месяц:</strong> ${book.rental_price_month} ₽</p>
                <p><strong>Аренда на 3 месяца:</strong> ${book.rental_price_3months} ₽</p>
            </div>
            ${currentUser ? `
                <div class="actions">
                    <button class="btn btn-primary" onclick="purchaseBook(${book.id}, ${book.price})">Купить</button>
                    <button class="btn btn-secondary" onclick="rentBook(${book.id}, '2weeks', ${book.rental_price_2weeks})">Аренда 2 недели</button>
                    <button class="btn btn-secondary" onclick="rentBook(${book.id}, 'month', ${book.rental_price_month})">Аренда месяц</button>
                    <button class="btn btn-secondary" onclick="rentBook(${book.id}, '3months', ${book.rental_price_3months})">Аренда 3 месяца</button>
                </div>
            ` : '<p>Войдите, чтобы купить или арендовать книгу</p>'}
        `;
        
        modal.style.display = 'block';
    } catch (error) {
        alert('Ошибка загрузки книги: ' + error.message);
    }
}

// Покупка книги
async function purchaseBook(bookId, price) {
    if (!confirm(`Купить книгу за ${price} ₽?`)) return;
    
    try {
        const response = await fetch('/api/purchase', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bookId })
        });
        const data = await response.json();
        if (data.success) {
            alert('Книга успешно куплена!');
            document.getElementById('bookModal').style.display = 'none';
        } else {
            alert(data.error || 'Ошибка покупки');
        }
    } catch (error) {
        alert('Ошибка: ' + error.message);
    }
}

// Аренда книги
async function rentBook(bookId, rentalType, price) {
    const typeNames = {
        '2weeks': '2 недели',
        'month': 'месяц',
        '3months': '3 месяца'
    };
    
    if (!confirm(`Арендовать книгу на ${typeNames[rentalType]} за ${price} ₽?`)) return;
    
    try {
        const response = await fetch('/api/rent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bookId, rentalType })
        });
        const data = await response.json();
        if (data.success) {
            alert(`Книга успешно арендована на ${typeNames[rentalType]}!`);
            document.getElementById('bookModal').style.display = 'none';
        } else {
            alert(data.error || 'Ошибка аренды');
        }
    } catch (error) {
        alert('Ошибка: ' + error.message);
    }
}

// Показать мои аренды
async function showMyRentals() {
    try {
        const response = await fetch('/api/my-rentals');
        const rentals = await response.json();
        
        const modal = document.getElementById('rentalsModal');
        const list = document.getElementById('rentalsList');
        
        if (rentals.length === 0) {
            list.innerHTML = '<p>У вас нет активных аренд</p>';
        } else {
            list.innerHTML = rentals.map(rental => {
                const endDate = new Date(rental.end_date);
                const daysLeft = Math.ceil((endDate - new Date()) / (1000 * 60 * 60 * 24));
                const statusClass = daysLeft < 0 ? 'expired' : daysLeft < 3 ? 'expiring' : 'active';
                
                return `
                    <div class="rental-item ${statusClass}">
                        <h3>${rental.title}</h3>
                        <p><strong>Автор:</strong> ${rental.author}</p>
                        <p><strong>Тип аренды:</strong> ${rental.rental_type}</p>
                        <p><strong>Дата окончания:</strong> ${endDate.toLocaleDateString('ru-RU')}</p>
                        <p><strong>Осталось дней:</strong> ${daysLeft > 0 ? daysLeft : 'Просрочено'}</p>
                        <p><strong>Цена:</strong> ${rental.price_paid} ₽</p>
                    </div>
                `;
            }).join('');
        }
        
        modal.style.display = 'block';
    } catch (error) {
        alert('Ошибка загрузки аренд: ' + error.message);
    }
}

// Настройка модальных окон
function setupModalListeners() {
    const modals = document.querySelectorAll('.modal');
    const closes = document.querySelectorAll('.close');
    
    closes.forEach(close => {
        close.addEventListener('click', () => {
            modals.forEach(modal => modal.style.display = 'none');
        });
    });
    
    window.addEventListener('click', (e) => {
        modals.forEach(modal => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    });
}

