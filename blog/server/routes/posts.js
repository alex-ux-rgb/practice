const express = require('express');
const { getDb } = require('../database/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all public posts or posts from subscribed users
router.get('/', authenticateToken, (req, res) => {
  const db = getDb();
  const userId = req.user.id;
  const { tag, sort = 'newest' } = req.query;

  let query = `
    SELECT p.*, u.username,
      GROUP_CONCAT(t.name) as tags
    FROM posts p
    JOIN users u ON p.user_id = u.id
    LEFT JOIN post_tags pt ON p.id = pt.post_id
    LEFT JOIN tags t ON pt.tag_id = t.id
    WHERE (p.is_public = 1 OR p.user_id = ? OR EXISTS (
      SELECT 1 FROM subscriptions s 
      WHERE s.subscriber_id = ? AND s.subscribed_to_id = p.user_id
    ))
  `;

  const params = [userId, userId];

  if (tag) {
    query += ` AND EXISTS (
      SELECT 1 FROM post_tags pt2 
      JOIN tags t2 ON pt2.tag_id = t2.id 
      WHERE pt2.post_id = p.id AND t2.name = ?
    )`;
    params.push(tag);
  }

  query += ` GROUP BY p.id`;

  // Sorting
  if (sort === 'oldest') {
    query += ` ORDER BY p.created_at ASC`;
  } else if (sort === 'title') {
    query += ` ORDER BY p.title ASC`;
  } else {
    query += ` ORDER BY p.created_at DESC`;
  }

  db.all(query, params, (err, posts) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(posts.map(post => ({
      ...post,
      tags: post.tags ? post.tags.split(',') : [],
      is_public: Boolean(post.is_public),
      is_hidden: Boolean(post.is_hidden)
    })));
  });
});

// Get posts from subscribed users
router.get('/subscriptions', authenticateToken, (req, res) => {
  const db = getDb();
  const userId = req.user.id;
  const { tag, sort = 'newest' } = req.query;

  let query = `
    SELECT p.*, u.username,
      GROUP_CONCAT(t.name) as tags
    FROM posts p
    JOIN users u ON p.user_id = u.id
    JOIN subscriptions s ON s.subscribed_to_id = p.user_id
    LEFT JOIN post_tags pt ON p.id = pt.post_id
    LEFT JOIN tags t ON pt.tag_id = t.id
    WHERE s.subscriber_id = ?
  `;

  const params = [userId];

  if (tag) {
    query += ` AND EXISTS (
      SELECT 1 FROM post_tags pt2 
      JOIN tags t2 ON pt2.tag_id = t2.id 
      WHERE pt2.post_id = p.id AND t2.name = ?
    )`;
    params.push(tag);
  }

  query += ` GROUP BY p.id`;

  if (sort === 'oldest') {
    query += ` ORDER BY p.created_at ASC`;
  } else if (sort === 'title') {
    query += ` ORDER BY p.title ASC`;
  } else {
    query += ` ORDER BY p.created_at DESC`;
  }

  db.all(query, params, (err, posts) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(posts.map(post => ({
      ...post,
      tags: post.tags ? post.tags.split(',') : [],
      is_public: Boolean(post.is_public),
      is_hidden: Boolean(post.is_hidden)
    })));
  });
});

// Get single post (including hidden posts if user has access)
router.get('/:id', authenticateToken, (req, res) => {
  const db = getDb();
  const postId = req.params.id;
  const userId = req.user.id;

  const query = `
    SELECT p.*, u.username,
      GROUP_CONCAT(t.name) as tags
    FROM posts p
    JOIN users u ON p.user_id = u.id
    LEFT JOIN post_tags pt ON p.id = pt.post_id
    LEFT JOIN tags t ON pt.tag_id = t.id
    WHERE p.id = ? AND (
      p.is_public = 1 OR 
      p.user_id = ? OR 
      EXISTS (
        SELECT 1 FROM subscriptions s 
        WHERE s.subscriber_id = ? AND s.subscribed_to_id = p.user_id
      )
    )
    GROUP BY p.id
  `;

  db.get(query, [postId, userId, userId], (err, post) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!post) {
      return res.status(404).json({ error: 'Post not found or access denied' });
    }

    // Check if post is hidden and user doesn't have direct access
    if (post.is_hidden && post.user_id !== userId) {
      // Check if user is subscribed
      db.get('SELECT * FROM subscriptions WHERE subscriber_id = ? AND subscribed_to_id = ?',
        [userId, post.user_id], (err, subscription) => {
          if (err || !subscription) {
            return res.status(403).json({ error: 'This post is hidden and requires subscription' });
          }
          res.json({
            ...post,
            tags: post.tags ? post.tags.split(',') : [],
            is_public: Boolean(post.is_public),
            is_hidden: Boolean(post.is_hidden)
          });
        });
    } else {
      res.json({
        ...post,
        tags: post.tags ? post.tags.split(',') : [],
        is_public: Boolean(post.is_public),
        is_hidden: Boolean(post.is_hidden)
      });
    }
  });
});

// Create post
router.post('/', authenticateToken, (req, res) => {
  const db = getDb();
  const { title, content, is_public = true, is_hidden = false, tags = [] } = req.body;
  const userId = req.user.id;

  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required' });
  }

  db.run('INSERT INTO posts (user_id, title, content, is_public, is_hidden) VALUES (?, ?, ?, ?, ?)',
    [userId, title, content, is_public ? 1 : 0, is_hidden ? 1 : 0],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Error creating post' });
      }

      const postId = this.lastID;

      // Add tags
      if (tags && tags.length > 0) {
        tags.forEach(tagName => {
          // Get or create tag
          db.get('SELECT id FROM tags WHERE name = ?', [tagName], (err, tag) => {
            if (err) return;
            
            let tagId;
            if (tag) {
              tagId = tag.id;
            } else {
              db.run('INSERT INTO tags (name) VALUES (?)', [tagName], function(err) {
                if (!err) {
                  tagId = this.lastID;
                  db.run('INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)', [postId, tagId]);
                }
              });
              return;
            }
            
            db.run('INSERT OR IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)', [postId, tagId]);
          });
        });
      }

      res.status(201).json({
        message: 'Post created successfully',
        post: { id: postId, title, content, is_public, is_hidden, tags }
      });
    });
});

// Update post
router.put('/:id', authenticateToken, (req, res) => {
  const db = getDb();
  const postId = req.params.id;
  const userId = req.user.id;
  const { title, content, is_public, is_hidden, tags } = req.body;

  // Check if post belongs to user
  db.get('SELECT * FROM posts WHERE id = ?', [postId], (err, post) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    if (post.user_id !== userId) {
      return res.status(403).json({ error: 'You can only edit your own posts' });
    }

    const updateFields = [];
    const updateValues = [];

    if (title !== undefined) {
      updateFields.push('title = ?');
      updateValues.push(title);
    }
    if (content !== undefined) {
      updateFields.push('content = ?');
      updateValues.push(content);
    }
    if (is_public !== undefined) {
      updateFields.push('is_public = ?');
      updateValues.push(is_public ? 1 : 0);
    }
    if (is_hidden !== undefined) {
      updateFields.push('is_hidden = ?');
      updateValues.push(is_hidden ? 1 : 0);
    }
    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    updateValues.push(postId);

    const query = `UPDATE posts SET ${updateFields.join(', ')} WHERE id = ?`;

    db.run(query, updateValues, (err) => {
      if (err) {
        return res.status(500).json({ error: 'Error updating post' });
      }

      // Update tags if provided
      if (tags !== undefined) {
        // Remove existing tags
        db.run('DELETE FROM post_tags WHERE post_id = ?', [postId], () => {
          // Add new tags
          if (tags && tags.length > 0) {
            tags.forEach(tagName => {
              db.get('SELECT id FROM tags WHERE name = ?', [tagName], (err, tag) => {
                if (err) return;
                
                let tagId;
                if (tag) {
                  tagId = tag.id;
                  db.run('INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)', [postId, tagId]);
                } else {
                  db.run('INSERT INTO tags (name) VALUES (?)', [tagName], function(err) {
                    if (!err) {
                      tagId = this.lastID;
                      db.run('INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)', [postId, tagId]);
                    }
                  });
                }
              });
            });
          }
        });
      }

      res.json({ message: 'Post updated successfully' });
    });
  });
});

// Delete post
router.delete('/:id', authenticateToken, (req, res) => {
  const db = getDb();
  const postId = req.params.id;
  const userId = req.user.id;

  // Check if post belongs to user
  db.get('SELECT * FROM posts WHERE id = ?', [postId], (err, post) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    if (post.user_id !== userId) {
      return res.status(403).json({ error: 'You can only delete your own posts' });
    }

    db.run('DELETE FROM posts WHERE id = ?', [postId], (err) => {
      if (err) {
        return res.status(500).json({ error: 'Error deleting post' });
      }
      res.json({ message: 'Post deleted successfully' });
    });
  });
});

// Get all tags
router.get('/tags/all', authenticateToken, (req, res) => {
  const db = getDb();
  db.all('SELECT name, COUNT(*) as count FROM tags JOIN post_tags ON tags.id = post_tags.tag_id GROUP BY tags.id, tags.name ORDER BY count DESC', 
    [], (err, tags) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(tags);
    });
});

module.exports = router;

