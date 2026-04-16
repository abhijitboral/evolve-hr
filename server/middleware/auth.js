const AuthService = require('../services/authService');

/**
 * Verify JWT token from Authorization header
 */
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = AuthService.extractToken(authHeader);

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const decoded = AuthService.verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  req.user = decoded;
  next();
};

/**
 * Verify session authentication
 */
const verifySession = (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  
  req.user = req.session.user;
  next();
};

/**
 * Optional: Verify either token or session
 */
const verifyAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = AuthService.extractToken(authHeader);

  if (token) {
    const decoded = AuthService.verifyToken(token);
    if (decoded) {
      req.user = decoded;
      return next();
    }
  }

  if (req.session && req.session.user) {
    req.user = req.session.user;
    return next();
  }

  res.status(401).json({ error: 'Authentication required' });
};

module.exports = {
  verifyToken,
  verifySession,
  verifyAuth
};
