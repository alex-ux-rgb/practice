import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import axios from 'axios'
import { useAuth } from '../context/AuthContext'
import './TravelDetail.css'

function TravelDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [travel, setTravel] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    fetchTravel()
  }, [id])

  const fetchTravel = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`/api/travels/${id}`)
      setTravel(response.data)
      setError('')
    } catch (err) {
      setError('Ошибка загрузки записи')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Вы уверены, что хотите удалить эту запись?')) {
      return
    }

    try {
      setDeleting(true)
      await axios.delete(`/api/travels/${id}`)
      navigate('/my-travels')
    } catch (err) {
      setError('Ошибка удаления записи')
      console.error(err)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return <div className="loading">Загрузка...</div>
  }

  if (error || !travel) {
    return (
      <div className="container">
        <div className="error">{error || 'Запись не найдена'}</div>
        <Link to="/" className="btn btn-primary">Вернуться к списку</Link>
      </div>
    )
  }

  const isOwner = user && (user.id === travel.userId?._id || user.id === travel.userId?.id || (typeof travel.userId === 'string' && user.id === travel.userId))

  return (
    <div className="container">
      <div className="travel-detail">
        <div className="travel-detail-header">
          <h1>{travel.title}</h1>
          {isOwner && (
            <div className="travel-actions">
              <Link to={`/edit-travel/${id}`} className="btn btn-secondary">
                Редактировать
              </Link>
              <button
                onClick={handleDelete}
                className="btn btn-danger"
                disabled={deleting}
              >
                {deleting ? 'Удаление...' : 'Удалить'}
              </button>
            </div>
          )}
        </div>

        <div className="travel-author-info">
          <span>👤 Автор: {travel.userId?.username || 'Неизвестный'}</span>
          <span>📅 Создано: {new Date(travel.createdAt).toLocaleDateString('ru-RU')}</span>
        </div>

        {travel.images && travel.images.length > 0 && (
          <div className="travel-images">
            {travel.images.map((image, index) => (
              <img
                key={index}
                src={`http://localhost:5000${image}`}
                alt={`${travel.title} - ${index + 1}`}
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/800x400?text=No+Image'
                }}
              />
            ))}
          </div>
        )}

        <div className="travel-info-grid">
          <div className="info-card">
            <h3>📍 Местоположение</h3>
            <p className="location-name">{travel.location.name}</p>
            <p className="coordinates">
              Координаты: {travel.location.coordinates.latitude}, {travel.location.coordinates.longitude}
            </p>
            <a
              href={`https://www.google.com/maps?q=${travel.location.coordinates.latitude},${travel.location.coordinates.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="map-link"
            >
              🗺️ Открыть на карте
            </a>
          </div>

          <div className="info-card">
            <h3>💰 Стоимость</h3>
            <p className="cost-amount">
              {travel.cost.amount} {travel.cost.currency}
            </p>
          </div>

          <div className="info-card">
            <h3>📅 Даты</h3>
            <p>Начало: {new Date(travel.startDate).toLocaleDateString('ru-RU')}</p>
            <p>Окончание: {new Date(travel.endDate).toLocaleDateString('ru-RU')}</p>
          </div>
        </div>

        <div className="travel-description">
          <h3>Описание</h3>
          <p>{travel.description}</p>
        </div>

        <div className="travel-detail-actions">
          <Link to="/" className="btn btn-secondary">
            ← Вернуться к списку
          </Link>
        </div>
      </div>
    </div>
  )
}

export default TravelDetail

