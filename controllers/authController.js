const bcrypt = require('bcrypt');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

exports.showRegister = (_req, res) => res.render('register', { title: 'Create your account' });
exports.showLogin = (_req, res) => res.render('login', { title: 'Welcome back' });

exports.register = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array().map((e) => e.msg).join(' '));
    return res.redirect('/register');
  }
  const { name, email, password, course, semester } = req.body;
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    req.flash('error', 'An account with that email already exists.');
    return res.redirect('/register');
  }
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 12), course, semester });
  req.session.userId = user._id.toString();
  req.session.regenerate((err) => {
    if (err) return res.status(500).render('error', { title: 'Session error', message: 'Please sign in to continue.' });
    req.session.userId = user._id.toString();
    req.flash('success', 'Your StudySphere account is ready.');
    res.redirect('/dashboard');
  });
});

exports.login = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', 'Enter a valid email and password.');
    return res.redirect('/login');
  }
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
    req.flash('error', 'Email or password was not recognized.');
    return res.redirect('/login');
  }
  const returnTo = req.session.returnTo || '/dashboard';
  req.session.regenerate((err) => {
    if (err) return res.status(500).render('error', { title: 'Session error', message: 'Please try signing in again.' });
    req.session.userId = user._id.toString();
    req.flash('success', `Welcome back, ${user.name.split(' ')[0]}!`);
    res.redirect(returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/dashboard');
  });
});

exports.logout = (req, res, next) => req.session.destroy((err) => {
  if (err) return next(err);
  res.clearCookie('studysphere.sid');
  res.redirect('/');
});
