import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import './TravelList.css'

function TravelList() {
  const [travels, setTravels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchTravels()
  }, [])

  const fetchTravels = async () => {
    try {
      setLoading(true)
      const response = await axios.get('/api/travels')
      setTravels(response.data)
      setError('')
    } catch (err) {
      setError('Ошибка загрузки путешествий')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="loading">Загрузка путешествий...</div>
  }

  return (
    <div className="container">
      <div className="travel-list-header">
        <h1>🌍 Все путешествия</h1>
        <p>Откройте для себя удивительные места, которые посетили другие путешественники</p>
      </div>
      
      {error && <div className="error">{error}</div>}
      
      {travels.length === 0 ? (
        <div className="empty-state">
          <p>Пока нет записей о путешествиях. Будьте первым!</p>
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
                    <span className="travel-author">
                      👤 {travel.userId?.username || 'Неизвестный'}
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

export default TravelList

