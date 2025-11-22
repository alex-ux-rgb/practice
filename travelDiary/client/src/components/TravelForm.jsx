import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import './TravelForm.css'

function TravelForm() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    locationName: '',
    latitude: '',
    longitude: '',
    cost: '',
    currency: 'USD',
    startDate: '',
    endDate: ''
  })
  const [images, setImages] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [gettingLocation, setGettingLocation] = useState(false)

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleImageChange = (e) => {
    if (e.target.files) {
      setImages(Array.from(e.target.files))
    }
  }

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Геолокация не поддерживается вашим браузером')
      return
    }

    setGettingLocation(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData({
          ...formData,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6)
        })
        setGettingLocation(false)
      },
      (error) => {
        setError('Не удалось получить геолокацию: ' + error.message)
        setGettingLocation(false)
      }
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const data = new FormData()
      Object.keys(formData).forEach(key => {
        data.append(key, formData[key])
      })
      
      images.forEach((image, index) => {
        data.append('images', image)
      })

      await axios.post('/api/travels', data, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      navigate('/my-travels')
    } catch (err) {
      setError(err.response?.data?.message || 'Ошибка создания записи')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <div className="travel-form-container">
        <h1>✈️ Создать запись о путешествии</h1>
        {error && <div className="error">{error}</div>}
        
        <form onSubmit={handleSubmit} className="travel-form">
          <div className="form-group">
            <label>Название путешествия *</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              placeholder="Например: Отдых в Париже"
            />
          </div>

          <div className="form-group">
            <label>Описание *</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              required
              placeholder="Расскажите о своем путешествии..."
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Название места *</label>
              <input
                type="text"
                name="locationName"
                value={formData.locationName}
                onChange={handleChange}
                required
                placeholder="Например: Париж, Франция"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Широта *</label>
              <div className="location-input-group">
                <input
                  type="number"
                  name="latitude"
                  value={formData.latitude}
                  onChange={handleChange}
                  required
                  step="any"
                  placeholder="55.7558"
                />
                <button
                  type="button"
                  onClick={getCurrentLocation}
                  className="btn btn-secondary"
                  disabled={gettingLocation}
                >
                  {gettingLocation ? 'Получение...' : '📍 Моя геолокация'}
                </button>
              </div>
            </div>
            <div className="form-group">
              <label>Долгота *</label>
              <input
                type="number"
                name="longitude"
                value={formData.longitude}
                onChange={handleChange}
                required
                step="any"
                placeholder="37.6173"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Стоимость путешествия *</label>
              <input
                type="number"
                name="cost"
                value={formData.cost}
                onChange={handleChange}
                required
                min="0"
                step="0.01"
                placeholder="1000"
              />
            </div>
            <div className="form-group">
              <label>Валюта</label>
              <select
                name="currency"
                value={formData.currency}
                onChange={handleChange}
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="RUB">RUB</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Дата начала *</label>
              <input
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Дата окончания *</label>
              <input
                type="date"
                name="endDate"
                value={formData.endDate}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Изображения (до 5 файлов)</label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageChange}
            />
            {images.length > 0 && (
              <div className="image-preview">
                <p>Выбрано изображений: {images.length}</p>
              </div>
            )}
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Создание...' : 'Создать запись'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="btn btn-secondary"
            >
              Отмена
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default TravelForm

