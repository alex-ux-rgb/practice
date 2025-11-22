import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import axios from 'axios';
import Login from './components/Login';
import Register from './components/Register';
import PostsList from './components/PostsList';
import PostDetail from './components/PostDetail';
import CreatePost from './components/CreatePost';
import EditPost from './components/EditPost';
import UsersList from './components/UsersList';
import './App.css';

axios.defaults.baseURL = 'http://localhost:5000/api';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      setUser(JSON.parse(userData));
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    setLoading(false);
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    delete axios.defaults.headers.common['Authorization'];
  };

  if (loading) {
    return <div className="container">Загрузка...</div>;
  }

  return (
    <Router>
      <div className="App">
        <nav className="navbar">
          <div className="navbar-content">
            <Link to="/" className="navbar-brand">📝 Blog App</Link>
            <div className="navbar-links">
              {user ? (
                <>
                  <Link to="/">Главная</Link>
                  <Link to="/posts/subscriptions">Подписки</Link>
                  <Link to="/posts/create">Создать пост</Link>
                  <Link to="/users">Пользователи</Link>
                  <span>Привет, {user.username}!</span>
                  <button onClick={logout} className="btn btn-secondary">Выйти</button>
                </>
              ) : (
                <>
                  <Link to="/login">Вход</Link>
                  <Link to="/register">Регистрация</Link>
                </>
              )}
            </div>
          </div>
        </nav>

        <div className="container">
          <Routes>
            <Route path="/login" element={user ? <Navigate to="/" /> : <Login onLogin={login} />} />
            <Route path="/register" element={user ? <Navigate to="/" /> : <Register onLogin={login} />} />
            <Route path="/" element={user ? <PostsList /> : <Navigate to="/login" />} />
            <Route path="/posts/subscriptions" element={user ? <PostsList subscriptions /> : <Navigate to="/login" />} />
            <Route path="/posts/create" element={user ? <CreatePost /> : <Navigate to="/login" />} />
            <Route path="/posts/:id" element={user ? <PostDetail /> : <Navigate to="/login" />} />
            <Route path="/posts/:id/edit" element={user ? <EditPost /> : <Navigate to="/login" />} />
            <Route path="/users" element={user ? <UsersList /> : <Navigate to="/login" />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;

