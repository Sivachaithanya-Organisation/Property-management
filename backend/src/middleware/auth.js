const crypto = require('crypto');
const jwt = require('jsonwebtoken');

// If JWT_SECRET is not provided, use a random one for this process (tokens die on restart,
// which matches the in-memory data store).
const FALLBACK = crypto.randomBytes(32).toString('hex');
const SECRET = () => process.env.JWT_SECRET || FALLBACK;

exports.signToken = (userId) => jwt.sign({ id: userId }, SECRET(), { expiresIn: '7d' });

const readToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

exports.requireAuth = (req, res, next) => {
  const token = readToken(req);
  if (!token) return res.status(401).json({ message: 'Authentication required' });
  try {
    req.userId = jwt.verify(token, SECRET()).id;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

exports.optionalAuth = (req, res, next) => {
  const token = readToken(req);
  if (token) {
    try {
      req.userId = jwt.verify(token, SECRET()).id;
    } catch {
      /* treat as anonymous */
    }
  }
  next();
};
