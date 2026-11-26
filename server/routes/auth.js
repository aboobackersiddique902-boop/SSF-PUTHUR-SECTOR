const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      unitId: user.unitId ? user.unitId._id || user.unitId : null,
    },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
};

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required.' });
    }

    const user = await User.findOne({ username: username.trim().toLowerCase() }).populate(
      'unitId',
      'unitName unitCode'
    );

    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    const token = generateToken(user);

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        unit: user.unitId
          ? {
              id: user.unitId._id,
              unitName: user.unitId.unitName,
              unitCode: user.unitId.unitCode,
            }
          : null,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error during authentication.' });
  }
});

// GET /api/auth/me
router.get('/me', verifyToken, async (req, res) => {
  const user = req.user;
  res.json({
    user: {
      id: user._id,
      username: user.username,
      role: user.role,
      unit: user.unitId
        ? {
            id: user.unitId._id,
            unitName: user.unitId.unitName,
            unitCode: user.unitId.unitCode,
          }
        : null,
    },
  });
});

module.exports = router;
