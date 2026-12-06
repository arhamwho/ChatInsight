const bcrypt = require('bcryptjs')
const User = require('../models/User')
const AppError = require('../utils/AppError')
const { signToken } = require('../middleware/auth')

async function register(req, res) {
  const { name, email, password } = req.body
  if (!name || !email || !password) {
    throw new AppError('name, email, and password are required', 400)
  }
  const existing = await User.findOne({ email: email.toLowerCase() })
  if (existing) throw new AppError('Email already registered', 409)

  const passwordHash = await bcrypt.hash(password, 12)
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: 'analyst',
  })

  const token = signToken(user)
  res.status(201).json({
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  })
}

async function login(req, res) {
  const { email, password } = req.body
  if (!email || !password) throw new AppError('email and password are required', 400)

  const user = await User.findOne({ email: email.toLowerCase() })
  if (!user) throw new AppError('Invalid credentials', 401)

  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) throw new AppError('Invalid credentials', 401)

  const token = signToken(user)
  res.json({
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  })
}

async function me(req, res) {
  res.json({ user: req.user })
}

module.exports = { register, login, me }