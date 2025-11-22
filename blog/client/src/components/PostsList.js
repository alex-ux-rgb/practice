import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const PostsList = ({ subscriptions = false }) => {
  const [posts, setPosts] = useState([]);
  const [tags, setTags] = useState([]);
  const [selectedTag, setSelectedTag] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      const endpoint = subscriptions ? '/posts/subscriptions' : '/posts';
      const response = await axios.get(endpoint, {
        params: { tag: selectedTag || undefined, sort: sortBy }
      });
      setPosts(response.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка загрузки постов');
    } finally {
      setLoading(false);
    }
  }, [subscriptions, selectedTag, sortBy]);

  const fetchTags = useCallback(async () => {
    try {
      const response = await axios.get('/posts/tags/all');
      setTags(response.data);
    } catch (err) {
      console.error('Error fetching tags:', err);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
    fetchTags();
  }, [fetchPosts, fetchTags]);

  const handleTagClick = (tagName) => {
    setSelectedTag(selectedTag === tagName ? '' : tagName);
  };

  if (loading) {
    return <div className="card">Загрузка постов...</div>;
  }

  return (
    <div>
      <h1 style={{ marginBottom: '24px', color: 'white' }}>
        {subscriptions ? 'Посты подписок' : 'Все посты'}
      </h1>

      <div className="filters">
        <select
          className="filter-select"
          value={selectedTag}
          onChange={(e) => setSelectedTag(e.target.value)}
        >
          <option value="">Все теги</option>
          {tags.map((tag) => (
            <option key={tag.name} value={tag.name}>
              {tag.name} ({tag.count})
            </option>
          ))}
        </select>

        <select
          className="filter-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          <option value="newest">Сначала новые</option>
          <option value="oldest">Сначала старые</option>
          <option value="title">По названию</option>
        </select>
      </div>

      {error && <div className="error">{error}</div>}

      {posts.length === 0 ? (
        <div className="card">
          <p>Постов пока нет</p>
        </div>
      ) : (
        posts.map((post) => (
          <div key={post.id} className="card">
            <div className="post-title">
              <Link to={`/posts/${post.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                {post.title}
              </Link>
              {post.is_hidden && (
                <span style={{ marginLeft: '10px', fontSize: '14px', color: '#dc3545' }}>
                  🔒 Скрытый
                </span>
              )}
              {!post.is_public && (
                <span style={{ marginLeft: '10px', fontSize: '14px', color: '#ffc107' }}>
                  🔐 Приватный
                </span>
              )}
            </div>
            <div className="post-meta">
              Автор: {post.username} | {new Date(post.created_at).toLocaleString('ru-RU')}
            </div>
            <div className="post-content">
              {post.content.substring(0, 200)}
              {post.content.length > 200 && '...'}
            </div>
            {post.tags && post.tags.length > 0 && (
              <div style={{ marginTop: '12px' }}>
                {post.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="tag"
                    onClick={() => handleTagClick(tag)}
                    style={{ cursor: 'pointer' }}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
            <div style={{ marginTop: '12px' }}>
              <Link to={`/posts/${post.id}`} className="btn btn-primary">
                Читать далее
              </Link>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default PostsList;

