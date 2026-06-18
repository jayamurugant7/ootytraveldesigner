const jwt = require('jsonwebtoken');
const dbHelper = require('../utils/dbHelper');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'ooty_travel_designer_secret_123';

const auth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    let token = '';

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.replace('Bearer ', '');
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'No authentication token, access denied.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await dbHelper.findById(User, decoded.id);

    if (!user) {
      return res.status(401).json({ success: false, message: 'Token verification failed, user not found.' });
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: 'Token is invalid or has expired.' });
  }
};

const adminAuth = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ success: false, message: 'Access denied. Administrator privileges required.' });
  }
};

module.exports = { auth, adminAuth, JWT_SECRET };
