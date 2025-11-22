const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Travel = require('../models/Travel');
const User = require('../models/User');
const authenticate = require('../middleware/auth');

const router = express.Router();

// Helper function to populate userId with user data
async function populateUser(travel) {
  if (travel && travel.userId) {
    const user = await User.findById(travel.userId);
    if (user) {
      travel.userId = User.toPublic(user);
    }
  }
  return travel;
}

async function populateUsers(travels) {
  const userIds = [...new Set(travels.map(t => t.userId))];
  const users = {};
  
  for (const userId of userIds) {
    const user = await User.findById(userId);
    if (user) {
      users[userId] = User.toPublic(user);
    }
  }
  
  return travels.map(travel => {
    if (travel.userId && users[travel.userId]) {
      travel.userId = users[travel.userId];
    }
    return travel;
  });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'travel-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Create travel entry
router.post('/', authenticate, upload.array('images', 5), async (req, res) => {
  try {
    const { title, description, locationName, latitude, longitude, cost, currency, startDate, endDate } = req.body;

    if (!title || !description || !locationName || !latitude || !longitude || !cost || !startDate || !endDate) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    const imagePaths = req.files ? req.files.map(file => `/uploads/${file.filename}`) : [];

    const travel = await Travel.create({
      userId: req.user._id,
      title,
      description,
      location: {
        name: locationName,
        coordinates: {
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude)
        }
      },
      images: imagePaths,
      cost: {
        amount: parseFloat(cost),
        currency: currency || 'USD'
      },
      startDate: new Date(startDate),
      endDate: new Date(endDate)
    });

    const populatedTravel = await populateUser(travel);

    res.status(201).json({
      message: 'Travel entry created successfully',
      travel: populatedTravel
    });
  } catch (error) {
    console.error('Create travel error:', error);
    res.status(500).json({ message: 'Server error creating travel entry' });
  }
});

// Get all travels (public)
router.get('/', async (req, res) => {
  try {
    const travels = await Travel.findAll(50);
    const populatedTravels = await populateUsers(travels);

    res.json(populatedTravels);
  } catch (error) {
    console.error('Get travels error:', error);
    res.status(500).json({ message: 'Server error fetching travels' });
  }
});

// Get user's own travels
router.get('/my-travels', authenticate, async (req, res) => {
  try {
    const travels = await Travel.findByUserId(req.user._id);
    const populatedTravels = await populateUsers(travels);

    res.json(populatedTravels);
  } catch (error) {
    console.error('Get my travels error:', error);
    res.status(500).json({ message: 'Server error fetching your travels' });
  }
});

// Get single travel by ID
router.get('/:id', async (req, res) => {
  try {
    const travel = await Travel.findById(req.params.id);

    if (!travel) {
      return res.status(404).json({ message: 'Travel entry not found' });
    }

    const populatedTravel = await populateUser(travel);
    res.json(populatedTravel);
  } catch (error) {
    console.error('Get travel error:', error);
    res.status(500).json({ message: 'Server error fetching travel entry' });
  }
});

// Update travel (only owner)
router.put('/:id', authenticate, upload.array('images', 5), async (req, res) => {
  try {
    const travel = await Travel.findById(req.params.id);

    if (!travel) {
      return res.status(404).json({ message: 'Travel entry not found' });
    }

    if (travel.userId !== req.user._id) {
      return res.status(403).json({ message: 'Not authorized to update this travel' });
    }

    const { title, description, locationName, latitude, longitude, cost, currency, startDate, endDate } = req.body;

    const updateData = {};
    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (locationName || latitude || longitude) {
      updateData.location = {
        name: locationName || travel.location.name,
        coordinates: {
          latitude: latitude ? parseFloat(latitude) : travel.location.coordinates.latitude,
          longitude: longitude ? parseFloat(longitude) : travel.location.coordinates.longitude
        }
      };
    }
    if (cost !== undefined || currency) {
      updateData.cost = {
        amount: cost !== undefined ? parseFloat(cost) : travel.cost.amount,
        currency: currency || travel.cost.currency
      };
    }
    if (startDate) updateData.startDate = new Date(startDate);
    if (endDate) updateData.endDate = new Date(endDate);

    if (req.files && req.files.length > 0) {
      const newImagePaths = req.files.map(file => `/uploads/${file.filename}`);
      updateData.images = [...(travel.images || []), ...newImagePaths];
    }

    const updatedTravel = await Travel.update(req.params.id, updateData);
    const populatedTravel = await populateUser(updatedTravel);

    res.json({
      message: 'Travel entry updated successfully',
      travel: populatedTravel
    });
  } catch (error) {
    console.error('Update travel error:', error);
    res.status(500).json({ message: 'Server error updating travel entry' });
  }
});

// Delete travel (only owner)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const travel = await Travel.findById(req.params.id);

    if (!travel) {
      return res.status(404).json({ message: 'Travel entry not found' });
    }

    if (travel.userId !== req.user._id) {
      return res.status(403).json({ message: 'Not authorized to delete this travel' });
    }

    // Delete associated images
    if (travel.images && travel.images.length > 0) {
      travel.images.forEach(imagePath => {
        const fullPath = path.join(__dirname, '..', imagePath);
        if (fs.existsSync(fullPath)) {
          fs.unlinkSync(fullPath);
        }
      });
    }

    await Travel.delete(req.params.id);

    res.json({ message: 'Travel entry deleted successfully' });
  } catch (error) {
    console.error('Delete travel error:', error);
    res.status(500).json({ message: 'Server error deleting travel entry' });
  }
});

module.exports = router;
