import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Navbar.css'

function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <nav className="navbar">
      <div className="container">
        <div className="navbar-content">
          <Link to="/" className="navbar-brand">
            🌍 Дневник Путешествий
          </Link>
          <div className="navbar-links">
            {user ? (
              <>
                <Link to="/create-travel" className="navbar-link">
                  ➕ Создать запись
                </Link>
                <Link to="/my-travels" className="navbar-link">
                  📖 Мои путешествия
                </Link>
                <span className="navbar-user">👤 {user.username}</span>
                <button onClick={handleLogout} className="btn btn-secondary">
                  Выйти
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="navbar-link">
                  Войти
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Регистрация
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navbar

