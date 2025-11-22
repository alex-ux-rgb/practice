const express = require('express');
const { getDb } = require('../database/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all users
router.get('/', authenticateToken, (req, res) => {
  const db = getDb();
  db.all('SELECT id, username, email, created_at FROM users ORDER BY username', 
    [], (err, users) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(users);
    });
});

// Subscribe to user
router.post('/:id/subscribe', authenticateToken, (req, res) => {
  const db = getDb();
  const subscriberId = req.user.id;
  const subscribedToId = parseInt(req.params.id);

  if (subscriberId === subscribedToId) {
    return res.status(400).json({ error: 'Cannot subscribe to yourself' });
  }

  // Check if user exists
  db.get('SELECT * FROM users WHERE id = ?', [subscribedToId], (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if already subscribed
    db.get('SELECT * FROM subscriptions WHERE subscriber_id = ? AND subscribed_to_id = ?',
      [subscriberId, subscribedToId], (err, subscription) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        if (subscription) {
          return res.status(400).json({ error: 'Already subscribed to this user' });
        }

        // Create subscription
        db.run('INSERT INTO subscriptions (subscriber_id, subscribed_to_id) VALUES (?, ?)',
          [subscriberId, subscribedToId], (err) => {
            if (err) {
              return res.status(500).json({ error: 'Error creating subscription' });
            }
            res.json({ message: 'Successfully subscribed' });
          });
      });
  });
});

// Unsubscribe from user
router.delete('/:id/subscribe', authenticateToken, (req, res) => {
  const db = getDb();
  const subscriberId = req.user.id;
  const subscribedToId = parseInt(req.params.id);

  db.run('DELETE FROM subscriptions WHERE subscriber_id = ? AND subscribed_to_id = ?',
    [subscriberId, subscribedToId], (err) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({ message: 'Successfully unsubscribed' });
    });
});

// Get user subscriptions
router.get('/subscriptions', authenticateToken, (req, res) => {
  const db = getDb();
  const userId = req.user.id;

  db.all(`SELECT u.id, u.username, u.email, s.created_at 
    FROM subscriptions s
    JOIN users u ON s.subscribed_to_id = u.id
    WHERE s.subscriber_id = ?
    ORDER BY s.created_at DESC`,
    [userId], (err, subscriptions) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json(subscriptions);
    });
});

// Check if subscribed to user
router.get('/:id/subscribed', authenticateToken, (req, res) => {
  const db = getDb();
  const subscriberId = req.user.id;
  const subscribedToId = parseInt(req.params.id);

  db.get('SELECT * FROM subscriptions WHERE subscriber_id = ? AND subscribed_to_id = ?',
    [subscriberId, subscribedToId], (err, subscription) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({ subscribed: !!subscription });
    });
});

module.exports = router;

