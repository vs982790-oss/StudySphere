require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./routes/auth');
const noteRoutes = require('./routes/notes');
const mainRoutes = require('./routes');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.disable('x-powered-by');
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.get('/healthz', (_req, res) => res.status(200).json({ status: 'ok' }));
app.use(helmet({ contentSecurityPolicy: { directives: { ...helmet.contentSecurityPolicy.getDefaultDirectives(), 'script-src': ["'self'", 'https://cdn.jsdelivr.net'], 'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdn.jsdelivr.net'], 'font-src': ["'self'", 'https://fonts.gstatic.com', 'https://cdn.jsdelivr.net'], 'img-src': ["'self'", 'data:'], 'object-src': ["'self'"] } } }));
app.use(express.urlencoded({ extended: false, limit: '20kb' }));
app.use('/css', express.static(path.join(__dirname, 'public', 'css')));
app.use('/js', express.static(path.join(__dirname, 'public', 'js')));
app.use('/images', express.static(path.join(__dirname, 'public', 'images')));

app.use(session({
  name: 'studysphere.sid',
  secret: process.env.SESSION_SECRET || 'development-only-change-this-secret',
  resave: false,
  saveUninitialized: false,
  store: process.env.MONGODB_URI ? MongoStore.create({ mongoUrl: process.env.MONGODB_URI, collectionName: 'sessions', ttl: 60 * 60 * 24 * 7 }) : undefined,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 1000 * 60 * 60 * 24 * 7 }
}));

app.use((req, res, next) => {
  req.flash = (type, message) => {
    if (!req.session.flash) req.session.flash = {};
    if (message !== undefined) {
      req.session.flash[type] = [...(req.session.flash[type] || []), message];
      return;
    }
    const messages = req.session.flash[type] || [];
    delete req.session.flash[type];
    return messages;
  };
  res.locals.currentUser = null;
  res.locals.flash = { success: req.flash('success'), error: req.flash('error') };
  res.locals.path = req.path;
  res.locals.formatDate = (date) => new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(date));
  if (!req.session.userId) return next();
  const User = require('./models/User');
  User.findById(req.session.userId).select('name email course semester').lean().then((user) => {
    res.locals.currentUser = user;
    next();
  }).catch(next);
});

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: 'Too many attempts. Please wait a little and try again.' });
app.use('/login', authLimiter);
app.use('/register', authLimiter);
app.use('/', mainRoutes);
app.use('/', authRoutes);
app.use('/notes', noteRoutes);

app.use((_req, res) => res.status(404).render('error', { title: 'Page not found', message: 'We couldn’t find that page. Try exploring the notes instead.' }));
app.use((err, _req, res, _next) => {
  console.error(err);
  if (res.headersSent) return;
  const message = process.env.NODE_ENV === 'production' ? 'Something went wrong. Please try again.' : (err.message || 'Something went wrong.');
  res.status(err.status || 500).render('error', { title: 'Something went wrong', message });
});

module.exports = app;
