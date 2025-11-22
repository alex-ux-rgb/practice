const Datastore = require('nedb');
const path = require('path');

const db = new Datastore({
  filename: path.join(__dirname, '../data/travels.db'),
  autoload: true
});

// Ensure indexes
db.ensureIndex({ fieldName: 'userId' });
db.ensureIndex({ fieldName: 'createdAt' });

class Travel {
  constructor(data) {
    this.userId = data.userId;
    this.title = data.title;
    this.description = data.description;
    this.location = data.location;
    this.images = data.images || [];
    this.cost = data.cost;
    this.startDate = data.startDate;
    this.endDate = data.endDate;
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  static async create(travelData) {
    return new Promise((resolve, reject) => {
      const travel = {
        userId: travelData.userId,
        title: travelData.title.trim(),
        description: travelData.description.trim(),
        location: {
          name: travelData.location.name,
          coordinates: {
            latitude: parseFloat(travelData.location.coordinates.latitude),
            longitude: parseFloat(travelData.location.coordinates.longitude)
          }
        },
        images: travelData.images || [],
        cost: {
          amount: parseFloat(travelData.cost.amount),
          currency: travelData.cost.currency || 'USD'
        },
        startDate: new Date(travelData.startDate),
        endDate: new Date(travelData.endDate),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      db.insert(travel, (err, newTravel) => {
        if (err) return reject(err);
        resolve(newTravel);
      });
    });
  }

  static async findById(id) {
    return new Promise((resolve, reject) => {
      db.findOne({ _id: id }, (err, travel) => {
        if (err) return reject(err);
        resolve(travel);
      });
    });
  }

  static async findByUserId(userId) {
    return new Promise((resolve, reject) => {
      db.find({ userId: userId })
        .sort({ createdAt: -1 })
        .exec((err, travels) => {
          if (err) return reject(err);
          resolve(travels);
        });
    });
  }

  static async findAll(limit = 50) {
    return new Promise((resolve, reject) => {
      db.find({})
        .sort({ createdAt: -1 })
        .limit(limit)
        .exec((err, travels) => {
          if (err) return reject(err);
          resolve(travels);
        });
    });
  }

  static async update(id, updateData) {
    return new Promise((resolve, reject) => {
      // First get the existing document to merge properly
      db.findOne({ _id: id }, (err, existingTravel) => {
        if (err) return reject(err);
        if (!existingTravel) {
          return reject(new Error('Travel not found'));
        }

        // Merge update data with existing data
        const updatedTravel = {
          ...existingTravel,
          ...updateData,
          updatedAt: new Date(),
          _id: id // Preserve _id
        };

        // Handle nested location updates
        if (updateData.location) {
          updatedTravel.location = {
            ...existingTravel.location,
            ...updateData.location
          };
          if (updateData.location.coordinates) {
            updatedTravel.location.coordinates = {
              ...existingTravel.location.coordinates,
              ...updateData.location.coordinates
            };
          }
        }

        // Handle nested cost updates
        if (updateData.cost) {
          updatedTravel.cost = {
            ...existingTravel.cost,
            ...updateData.cost
          };
        }

        // Parse numeric fields
        if (updatedTravel.location && updatedTravel.location.coordinates) {
          if (updatedTravel.location.coordinates.latitude !== undefined) {
            updatedTravel.location.coordinates.latitude = parseFloat(updatedTravel.location.coordinates.latitude);
          }
          if (updatedTravel.location.coordinates.longitude !== undefined) {
            updatedTravel.location.coordinates.longitude = parseFloat(updatedTravel.location.coordinates.longitude);
          }
        }

        if (updatedTravel.cost && updatedTravel.cost.amount !== undefined) {
          updatedTravel.cost.amount = parseFloat(updatedTravel.cost.amount);
        }

        if (updatedTravel.startDate) {
          updatedTravel.startDate = new Date(updatedTravel.startDate);
        }

        if (updatedTravel.endDate) {
          updatedTravel.endDate = new Date(updatedTravel.endDate);
        }

        // Update the document (replace entire document)
        db.update({ _id: id }, updatedTravel, {}, (err, numReplaced) => {
          if (err) return reject(err);
          if (numReplaced === 0) {
            return reject(new Error('Travel not found'));
          }
          resolve(updatedTravel);
        });
      });
    });
  }

  static async delete(id) {
    return new Promise((resolve, reject) => {
      db.remove({ _id: id }, {}, (err, numRemoved) => {
        if (err) return reject(err);
        if (numRemoved === 0) {
          return reject(new Error('Travel not found'));
        }
        resolve(true);
      });
    });
  }
}

module.exports = Travel;
