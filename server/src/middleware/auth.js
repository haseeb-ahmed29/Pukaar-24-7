import jwt from 'jsonwebtoken';
import config from '../config/env.js';

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      email: user.email,
      fullName: user.fullName,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpire || '7d' }
  );
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, __v, ...safe } = user;
  return safe;
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ ok: false, error: 'Authentication required. Please sign in.' });
  }
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.auth = decoded;
    return next();
  } catch {
    return res.status(401).json({ ok: false, error: 'Session expired or invalid token.' });
  }
}

export function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (token) {
    try {
      req.auth = jwt.verify(token, config.jwtSecret);
    } catch {
      req.auth = null;
    }
  }
  return next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth) {
      return res.status(401).json({ ok: false, error: 'Authentication required.' });
    }
    if (!roles.includes(req.auth.role)) {
      return res.status(403).json({
        ok: false,
        error: 'Access denied for your account role.',
      });
    }
    return next();
  };
}
