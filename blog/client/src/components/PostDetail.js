import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import Comments from './Comments';

const PostDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);

  const fetchPost = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/posts/${id}`);
      setPost(response.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка загрузки поста');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
    fetchPost();
  }, [fetchPost]);

  const handleDelete = async () => {
    if (!window.confirm('Вы уверены, что хотите удалить этот пост?')) {
      return;
    }

    try {
      await axios.delete(`/posts/${id}`);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка удаления поста');
    }
  };

  if (loading) {
    return <div className="card">Загрузка...</div>;
  }

  if (error && !post) {
    return (
      <div className="card">
        <div className="error">{error}</div>
        <Link to="/" className="btn btn-primary">Вернуться к постам</Link>
      </div>
    );
  }

  if (!post) {
    return <div className="card">Пост не найден</div>;
  }

  const isOwner = user && user.id === post.user_id;

  return (
    <div>
      <div className="card">
        {error && <div className="error">{error}</div>}
        
        <div className="post-title">{post.title}</div>
        <div className="post-meta">
          Автор: {post.username} | {new Date(post.created_at).toLocaleString('ru-RU')}
          {post.updated_at !== post.created_at && (
            <span> | Обновлено: {new Date(post.updated_at).toLocaleString('ru-RU')}</span>
          )}
        </div>

        {post.is_hidden && (
          <div style={{ 
            background: '#fff3cd', 
            padding: '12px', 
            borderRadius: '6px', 
            marginBottom: '16px',
            border: '1px solid #ffc107'
          }}>
            🔒 Этот пост скрыт и доступен только подписчикам
          </div>
        )}

        {!post.is_public && (
          <div style={{ 
            background: '#d1ecf1', 
            padding: '12px', 
            borderRadius: '6px', 
            marginBottom: '16px',
            border: '1px solid #0c5460'
          }}>
            🔐 Этот пост приватный
          </div>
        )}

        <div className="post-content" style={{ whiteSpace: 'pre-wrap' }}>
          {post.content}
        </div>

        {post.tags && post.tags.length > 0 && (
          <div style={{ marginTop: '16px' }}>
            <strong>Теги: </strong>
            {post.tags.map((tag, idx) => (
              <span key={idx} className="tag">#{tag}</span>
            ))}
          </div>
        )}

        {isOwner && (
          <div className="post-actions">
            <Link to={`/posts/${id}/edit`} className="btn btn-secondary">
              Редактировать
            </Link>
            <button onClick={handleDelete} className="btn btn-danger">
              Удалить
            </button>
          </div>
        )}

        <div style={{ marginTop: '20px' }}>
          <Link to="/" className="btn btn-primary">Вернуться к постам</Link>
        </div>
      </div>

      <Comments postId={id} />
    </div>
  );
};

export default PostDetail;

