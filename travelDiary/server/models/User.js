const Datastore = require('nedb');
const path = require('path');
const bcrypt = require('bcryptjs');

const db = new Datastore({
  filename: path.join(__dirname, '../data/users.db'),
  autoload: true
});

// Ensure indexes
db.ensureIndex({ fieldName: 'email', unique: true });
db.ensureIndex({ fieldName: 'username', unique: true });

class User {
  constructor(data) {
    this.username = data.username;
    this.email = data.email;
    this.password = data.password;
    this.createdAt = data.createdAt || new Date();
  }

  static async create(userData) {
    return new Promise((resolve, reject) => {
      // Hash password before saving
      bcrypt.hash(userData.password, 10, (err, hash) => {
        if (err) return reject(err);
        
        const user = {
          username: userData.username.trim(),
          email: userData.email.trim().toLowerCase(),
          password: hash,
          createdAt: new Date()
        };

        db.insert(user, (err, newUser) => {
          if (err) {
            // Handle duplicate key error
            if (err.errorType === 'uniqueViolated') {
              if (err.key === 'email') {
                return reject(new Error('User with this email already exists'));
              } else if (err.key === 'username') {
                return reject(new Error('User with this username already exists'));
              }
            }
            return reject(err);
          }
          resolve(newUser);
        });
      });
    });
  }

  static async findByEmail(email) {
    return new Promise((resolve, reject) => {
      db.findOne({ email: email.trim().toLowerCase() }, (err, user) => {
        if (err) return reject(err);
        resolve(user);
      });
    });
  }

  static async findById(id) {
    return new Promise((resolve, reject) => {
      db.findOne({ _id: id }, (err, user) => {
        if (err) return reject(err);
        resolve(user);
      });
    });
  }

  static async comparePassword(user, candidatePassword) {
    return new Promise((resolve, reject) => {
      bcrypt.compare(candidatePassword, user.password, (err, isMatch) => {
        if (err) return reject(err);
        resolve(isMatch);
      });
    });
  }

  static toPublic(user) {
    if (!user) return null;
    const { password, ...publicUser } = user;
    return publicUser;
  }
}

module.exports = User;
