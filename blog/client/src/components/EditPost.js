import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const EditPost = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [isHidden, setIsHidden] = useState(false);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchPost = useCallback(async () => {
    try {
      const response = await axios.get(`/posts/${id}`);
      const post = response.data;
      setTitle(post.title);
      setContent(post.content);
      setIsPublic(post.is_public);
      setIsHidden(post.is_hidden);
      setTags(post.tags || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка загрузки поста');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPost();
  }, [fetchPost]);

  const handleAddTag = (e) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      const tag = tagInput.trim().toLowerCase();
      if (!tags.includes(tag)) {
        setTags([...tags, tag]);
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title || !content) {
      setError('Заполните все обязательные поля');
      return;
    }

    try {
      await axios.put(`/posts/${id}`, {
        title,
        content,
        is_public: isPublic,
        is_hidden: isHidden,
        tags
      });
      navigate(`/posts/${id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка обновления поста');
    }
  };

  if (loading) {
    return <div className="card">Загрузка...</div>;
  }

  return (
    <div className="card" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <h2 style={{ marginBottom: '24px' }}>Редактировать пост</h2>
      {error && <div className="error">{error}</div>}
      
      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <label>Заголовок *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="input-group">
          <label>Содержание *</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
          />
        </div>

        <div className="checkbox-group">
          <input
            type="checkbox"
            id="isPublic"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
          />
          <label htmlFor="isPublic">Публичный пост</label>
        </div>

        <div className="checkbox-group">
          <input
            type="checkbox"
            id="isHidden"
            checked={isHidden}
            onChange={(e) => setIsHidden(e.target.checked)}
          />
          <label htmlFor="isHidden">Скрытый пост (только для подписчиков)</label>
        </div>

        <div className="input-group">
          <label>Теги</label>
          <div className="tags-input">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyPress={handleAddTag}
              placeholder="Введите тег и нажмите Enter"
            />
          </div>
          {tags.length > 0 && (
            <div style={{ marginTop: '12px' }}>
              {tags.map((tag, idx) => (
                <span key={idx} className="tag">
                  #{tag}
                  <span
                    onClick={() => handleRemoveTag(tag)}
                    style={{ marginLeft: '8px', cursor: 'pointer' }}
                  >
                    ×
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="submit" className="btn btn-primary">
            Сохранить изменения
          </button>
          <button
            type="button"
            onClick={() => navigate(`/posts/${id}`)}
            className="btn btn-secondary"
          >
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditPost;

