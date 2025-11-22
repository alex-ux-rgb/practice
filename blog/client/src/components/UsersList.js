import React, { useState, useEffect } from 'react';
import axios from 'axios';

const UsersList = () => {
  const [users, setUsers] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchUsers();
    fetchSubscriptions();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await axios.get('/users');
      setUsers(response.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка загрузки пользователей');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubscriptions = async () => {
    try {
      const response = await axios.get('/users/subscriptions');
      const subscribedIds = response.data.map(sub => sub.id);
      setSubscriptions(subscribedIds);
    } catch (err) {
      console.error('Error fetching subscriptions:', err);
    }
  };

  const handleSubscribe = async (userId) => {
    try {
      await axios.post(`/users/${userId}/subscribe`);
      setSubscriptions([...subscriptions, userId]);
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка подписки');
    }
  };

  const handleUnsubscribe = async (userId) => {
    try {
      await axios.delete(`/users/${userId}/subscribe`);
      setSubscriptions(subscriptions.filter(id => id !== userId));
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка отписки');
    }
  };

  if (loading) {
    return <div className="card">Загрузка пользователей...</div>;
  }

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  return (
    <div>
      <h1 style={{ marginBottom: '24px', color: 'white' }}>Пользователи</h1>
      {error && <div className="error">{error}</div>}

      <div className="card">
        <h3 style={{ marginBottom: '16px' }}>Мои подписки</h3>
        {subscriptions.length === 0 ? (
          <p>Вы еще ни на кого не подписаны</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {users
              .filter(u => subscriptions.includes(u.id))
              .map(u => (
                <li key={u.id} style={{ padding: '12px', borderBottom: '1px solid #e0e0e0' }}>
                  <strong>{u.username}</strong> ({u.email})
                  <button
                    onClick={() => handleUnsubscribe(u.id)}
                    className="btn btn-danger"
                    style={{ marginLeft: '12px', padding: '6px 12px', fontSize: '14px' }}
                  >
                    Отписаться
                  </button>
                </li>
              ))}
          </ul>
        )}
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '16px' }}>Все пользователи</h3>
        {users.length === 0 ? (
          <p>Пользователей нет</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {users
              .filter(u => u.id !== user.id)
              .map(u => (
                <li key={u.id} style={{ padding: '12px', borderBottom: '1px solid #e0e0e0' }}>
                  <strong>{u.username}</strong> ({u.email})
                  <span style={{ marginLeft: '12px', color: '#666', fontSize: '14px' }}>
                    Зарегистрирован: {new Date(u.created_at).toLocaleDateString('ru-RU')}
                  </span>
                  {subscriptions.includes(u.id) ? (
                    <button
                      onClick={() => handleUnsubscribe(u.id)}
                      className="btn btn-danger"
                      style={{ marginLeft: '12px', padding: '6px 12px', fontSize: '14px' }}
                    >
                      Отписаться
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSubscribe(u.id)}
                      className="btn btn-success"
                      style={{ marginLeft: '12px', padding: '6px 12px', fontSize: '14px' }}
                    >
                      Подписаться
                    </button>
                  )}
                </li>
              ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default UsersList;

