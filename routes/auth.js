const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/authController');
const { redirectIfAuthenticated, requireAuth } = require('../middleware/auth');
const router = express.Router();

router.get('/register', redirectIfAuthenticated, controller.showRegister);
router.post('/register', redirectIfAuthenticated,
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
  body('email').trim().isEmail().normalizeEmail().withMessage('Enter a valid email address.'),
  body('password').isLength({ min: 8, max: 72 }).withMessage('Password must be at least 8 characters.'),
  body('confirmPassword').custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match.'),
  body('course').trim().isLength({ min: 2, max: 80 }).withMessage('Enter your course.'),
  body('semester').isInt({ min: 1, max: 12 }).withMessage('Choose a semester from 1 to 12.'), controller.register);
router.get('/login', redirectIfAuthenticated, controller.showLogin);
router.post('/login', redirectIfAuthenticated,
  body('email').trim().isEmail().normalizeEmail().withMessage('Enter a valid email address.'),
  body('password').isLength({ min: 1, max: 72 }).withMessage('Enter your password.'), controller.login);
router.post('/logout', requireAuth, controller.logout);

module.exports = router;
