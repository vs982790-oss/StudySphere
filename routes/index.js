const express = require('express');
const { body } = require('express-validator');
const { requireAuth } = require('../middleware/auth');
const notes = require('../controllers/notesController');
const router = express.Router();

router.get('/', notes.home);
router.get('/dashboard', requireAuth, notes.dashboard);
router.get('/my-posts', requireAuth, notes.myPosts);
router.get('/my-posts/:id/edit', requireAuth, notes.showEdit);
router.post('/my-posts/:id', requireAuth,
  body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Title must be between 3 and 120 characters.'),
  body('subject').trim().isLength({ min: 2, max: 80 }).withMessage('Subject must be between 2 and 80 characters.'),
  body('semester').isInt({ min: 1, max: 12 }).withMessage('Choose a semester from 1 to 12.'),
  body('description').optional({ checkFalsy: true }).trim().isLength({ max: 1200 }).withMessage('Description must be 1,200 characters or fewer.'), notes.update);
router.post('/my-posts/:id/delete', requireAuth, notes.remove);
router.get('/profile', requireAuth, notes.profile);

module.exports = router;
