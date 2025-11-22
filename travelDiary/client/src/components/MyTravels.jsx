import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import './TravelList.css'

function MyTravels() {
  const [travels, setTravels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchMyTravels()
  }, [])

  const fetchMyTravels = async () => {
    try {
      setLoading(true)
      const response = await axios.get('/api/travels/my-travels')
      setTravels(response.data)
      setError('')
    } catch (err) {
      setError('Ошибка загрузки ваших путешествий')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="loading">Загрузка ваших путешествий...</div>
  }

  return (
    <div className="container">
      <div className="travel-list-header">
        <h1>📖 Мои путешествия</h1>
        <p>Управляйте своими записями о путешествиях</p>
      </div>
      
      {error && <div className="error">{error}</div>}
      
      {travels.length === 0 ? (
        <div className="empty-state">
          <p>У вас пока нет записей о путешествиях.</p>
          <Link to="/create-travel" className="btn btn-primary" style={{ marginTop: '20px' }}>
            Создать первую запись
          </Link>
        </div>
      ) : (
        <div className="travel-grid">
          {travels.map(travel => (
            <Link key={travel._id} to={`/travel/${travel._id}`} className="travel-card-link">
              <div className="travel-card">
                {travel.images && travel.images.length > 0 && (
                  <div className="travel-image">
                    <img 
                      src={`http://localhost:5000${travel.images[0]}`} 
                      alt={travel.title}
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/400x250?text=No+Image'
                      }}
                    />
                  </div>
                )}
                <div className="travel-content">
                  <h3>{travel.title}</h3>
                  <p className="travel-location">📍 {travel.location.name}</p>
                  <p className="travel-description">
                    {travel.description.length > 150 
                      ? travel.description.substring(0, 150) + '...' 
                      : travel.description}
                  </p>
                  <div className="travel-meta">
                    <span className="travel-cost">
                      💰 {travel.cost.amount} {travel.cost.currency}
                    </span>
                    <span className="travel-date">
                      📅 {new Date(travel.createdAt).toLocaleDateString('ru-RU')}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export default MyTravels

