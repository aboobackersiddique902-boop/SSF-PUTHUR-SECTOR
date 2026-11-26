const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Verifies the Bearer JWT and attaches the authenticated user to req.user.
 */
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Access denied. No token provided.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id)
      .select('-password')
      .populate('unitId', 'unitName unitCode');

    if (!user) {
      return res.status(401).json({ message: 'Invalid token. User no longer exists.' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ message: 'Invalid authentication token.' });
  }
};

/**
 * Allows only Sector Admins.
 */
const isSectorAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'sector_admin') {
    return res.status(403).json({
      message: 'Forbidden. Sector Admin privileges required for this action.',
    });
  }
  next();
};

/**
 * Allows only Unit Admins.
 */
const isUnitAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'unit_admin') {
    return res.status(403).json({
      message: 'Forbidden. Unit Admin access required.',
    });
  }
  next();
};

/**
 * Defense-in-depth: strictly blocks any mutating HTTP methods for Unit Admins.
 */
const enforceUnitReadOnly = (req, res, next) => {
  if (req.user && req.user.role === 'unit_admin' && req.method !== 'GET') {
    return res.status(403).json({
      message: 'Forbidden. Unit Admin accounts have strictly view-only access.',
    });
  }
  next();
};

module.exports = {
  verifyToken,
  isSectorAdmin,
  isUnitAdmin,
  enforceUnitReadOnly,
};
