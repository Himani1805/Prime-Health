const jwt = require('jsonwebtoken');
const User = require('../models/user.model.js');
const { getTenantDB } = require('../config/tenantDb.js');

const httpError = (message, statusCode) => Object.assign(new Error(message), { statusCode });

/**
 * Verifies the JWT, attaches the user and switches to the user's tenant database.
 */
exports.protect = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(httpError('Not authorized, no token', 401));

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return next(httpError('Your session has expired. Please log in again.', 401));
  }

  try {
    req.user = await User.findById(decoded.id);
    if (!req.user || req.user.status !== 'ACTIVE') {
      return next(httpError('Your session has expired. Please log in again.', 401));
    }
    if (!req.user.tenantId) {
      return next(httpError('User is not associated with any hospital tenant', 403));
    }
    req.tenantDB = await getTenantDB(req.user.tenantId);
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Role-Based Access Control (RBAC)
 * @param {...String} roles - List of allowed roles
 */
exports.authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(httpError('You do not have permission to perform this action', 403));
  }
  next();
};
