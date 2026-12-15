const express = require('express');
const bcrypt = require('bcryptjs');
const store = require('../store');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone });
const bad = (res, msg, status = 400) => res.status(status).json({ message: msg });
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || '');

router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
    const password = String(req.body.password || '');

    if (!name) return bad(res, 'Name is required');
    if (!isEmail(email)) return bad(res, 'Valid email is required');
    if (phone.length < 7) return bad(res, 'Valid phone is required');
    if (password.length < 6) return bad(res, 'Password must be at least 6 characters');
    if (store.findUserByEmail(email)) return bad(res, 'Email already registered', 409);

    const user = store.createUser({ name, email, phone, passwordHash: await bcrypt.hash(password, 10) });
    res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
  } catch (e) {
    next(e);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !password) return bad(res, 'Email and password are required');

    const user = store.findUserByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return bad(res, 'Invalid email or password', 401);
    }
    res.json({ token: signToken(user._id), user: publicUser(user) });
  } catch (e) {
    next(e);
  }
});

router.get('/me', requireAuth, (req, res) => {
  const user = store.findUserById(req.userId);
  if (!user) return bad(res, 'User not found', 404);
  res.json({ user: publicUser(user) });
});

module.exports = router;
