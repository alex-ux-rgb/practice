const express = require('express');
const { getDb } = require('../database/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get comments for a post
router.get('/post/:postId', authenticateToken, (req, res) => {
  const db = getDb();
  const postId = req.params.postId;

  db.all(`SELECT c.*, u.username 
    FROM comments c
    JOIN users u ON c.user_id = u.id
    WHERE c.post_id = ?
    ORDER BY c.created_at ASC`,
    [postId], (err, comments) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(comments);
    });
});

// Create comment
router.post('/', authenticateToken, (req, res) => {
  const db = getDb();
  const { post_id, content } = req.body;
  const userId = req.user.id;

  if (!post_id || !content) {
    return res.status(400).json({ error: 'Post ID and content are required' });
  }

  // Check if post exists and user has access
  db.get('SELECT * FROM posts WHERE id = ?', [post_id], (err, post) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Check access (public post or user's own post or subscribed)
    if (post.is_public === 0 && post.user_id !== userId) {
      db.get('SELECT * FROM subscriptions WHERE subscriber_id = ? AND subscribed_to_id = ?',
        [userId, post.user_id], (err, subscription) => {
          if (err || !subscription) {
            return res.status(403).json({ error: 'Access denied' });
          }
          createComment();
        });
    } else {
      createComment();
    }

    function createComment() {
      db.run('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)',
        [post_id, userId, content], function(err) {
          if (err) {
            return res.status(500).json({ error: 'Error creating comment' });
          }

          // Get the created comment with username
          db.get(`SELECT c.*, u.username 
            FROM comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.id = ?`, [this.lastID], (err, comment) => {
            if (err) {
              return res.status(500).json({ error: 'Error fetching comment' });
            }
            res.status(201).json(comment);
          });
        });
    }
  });
});

// Update comment
router.put('/:id', authenticateToken, (req, res) => {
  const db = getDb();
  const commentId = req.params.id;
  const userId = req.user.id;
  const { content } = req.body;

  if (!content) {
    return res.status(400).json({ error: 'Content is required' });
  }

  // Check if comment belongs to user
  db.get('SELECT * FROM comments WHERE id = ?', [commentId], (err, comment) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    if (comment.user_id !== userId) {
      return res.status(403).json({ error: 'You can only edit your own comments' });
    }

    db.run('UPDATE comments SET content = ? WHERE id = ?',
      [content, commentId], (err) => {
        if (err) {
          return res.status(500).json({ error: 'Error updating comment' });
        }
        res.json({ message: 'Comment updated successfully' });
      });
  });
});

// Delete comment
router.delete('/:id', authenticateToken, (req, res) => {
  const db = getDb();
  const commentId = req.params.id;
  const userId = req.user.id;

  // Check if comment belongs to user
  db.get('SELECT * FROM comments WHERE id = ?', [commentId], (err, comment) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    if (comment.user_id !== userId) {
      return res.status(403).json({ error: 'You can only delete your own comments' });
    }

    db.run('DELETE FROM comments WHERE id = ?', [commentId], (err) => {
      if (err) {
        return res.status(500).json({ error: 'Error deleting comment' });
      }
      res.json({ message: 'Comment deleted successfully' });
    });
  });
});

module.exports = router;

