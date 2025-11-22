import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const Comments = ({ postId }) => {
  const [comments, setComments] = useState([]);
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchComments = useCallback(async () => {
    try {
      const response = await axios.get(`/comments/post/${postId}`);
      setComments(response.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка загрузки комментариев');
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!content.trim()) {
      setError('Комментарий не может быть пустым');
      return;
    }

    try {
      const response = await axios.post('/comments', {
        post_id: postId,
        content: content.trim()
      });
      setComments([...comments, response.data]);
      setContent('');
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка добавления комментария');
    }
  };

  const handleDelete = async (commentId) => {
    if (!window.confirm('Вы уверены, что хотите удалить этот комментарий?')) {
      return;
    }

    try {
      await axios.delete(`/comments/${commentId}`);
      setComments(comments.filter(c => c.id !== commentId));
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка удаления комментария');
    }
  };

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  return (
    <div className="comments-section">
      <div className="card">
        <h3 style={{ marginBottom: '20px' }}>Комментарии ({comments.length})</h3>
        
        {error && <div className="error">{error}</div>}

        <form onSubmit={handleSubmit} style={{ marginBottom: '24px' }}>
          <div className="input-group">
            <label>Добавить комментарий</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Напишите ваш комментарий..."
              rows="3"
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Отправить
          </button>
        </form>

        {loading ? (
          <p>Загрузка комментариев...</p>
        ) : comments.length === 0 ? (
          <p style={{ color: '#666' }}>Комментариев пока нет. Будьте первым!</p>
        ) : (
          <div>
            {comments.map((comment) => (
              <div key={comment.id} className="comment">
                <div className="comment-author">{comment.username}</div>
                <div className="comment-content">{comment.content}</div>
                <div className="comment-meta">
                  {new Date(comment.created_at).toLocaleString('ru-RU')}
                  {user.id === comment.user_id && (
                    <button
                      onClick={() => handleDelete(comment.id)}
                      className="btn btn-danger"
                      style={{ 
                        marginLeft: '12px', 
                        padding: '4px 8px', 
                        fontSize: '12px' 
                      }}
                    >
                      Удалить
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Comments;

