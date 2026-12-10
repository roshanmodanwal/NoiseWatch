import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { protect } from '../middleware/auth.js';

const router = Router();
const makeToken = (user) => jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });

router.post('/register', asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (
  typeof name !== 'string' ||
  typeof email !== 'string' ||
  typeof password !== 'string' ||
  !name.trim() ||
  !email.trim() ||
  !password
) {
  throw new AppError(400, 'Name, email and password are required.');
}

const normalizedEmail = email.trim().toLowerCase();

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!emailPattern.test(normalizedEmail)) {
  throw new AppError(400, 'Please enter a valid email address.');
}

if (name.trim().length > 80) {
  throw new AppError(400, 'Name cannot exceed 80 characters.');
}
  if (password.length < 8) {
  throw new AppError(400, 'Password must contain at least 8 characters.');
}
  
  if (await User.exists({ email: normalizedEmail })) throw new AppError(409, 'An account with this email already exists.');
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash });
  res.status(201).json({ success: true, token: makeToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !email.trim() ||
    !password
  ) {
    throw new AppError(400, 'Email and password are required.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(normalizedEmail)) {
    throw new AppError(400, 'Please enter a valid email address.');
  }

  const user = await User.findOne({
    email: normalizedEmail
  }).select('+passwordHash');

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'Email or password is incorrect.');
  }

  if (!user.isActive) {
    throw new AppError(403, 'This account is disabled.');
  }

  res.json({
    success: true,
    token: makeToken(user),
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  });
}));

router.get('/me', protect, (req, res) => res.json({ success: true, user: { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role } }));
export default router;
