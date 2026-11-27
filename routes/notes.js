const express = require('express');
const { body } = require('express-validator');
const controller = require('../controllers/notesController');
const { requireAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const router = express.Router();

const noteFields = [
  body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Title must be between 3 and 120 characters.'),
  body('subject').trim().isLength({ min: 2, max: 80 }).withMessage('Subject must be between 2 and 80 characters.'),
  body('semester').isInt({ min: 1, max: 12 }).withMessage('Choose a semester from 1 to 12.'),
  body('description').optional({ checkFalsy: true }).trim().isLength({ max: 1200 }).withMessage('Description must be 1,200 characters or fewer.')
];

router.get('/', controller.explore);
router.get('/new', requireAuth, controller.showUpload);
router.post('/', requireAuth, (req, res, next) => upload.single('pdf')(req, res, (err) => {
  if (err) { req.flash('error', err.code === 'LIMIT_FILE_SIZE' ? `PDF must be ${Number(process.env.MAX_FILE_SIZE_MB) || 10} MB or smaller.` : err.message); return res.redirect('/notes/new'); }
  next();
}), noteFields, controller.create);
router.get('/:id/pdf', requireAuth, controller.download);
router.post('/:id/comments', requireAuth, body('comment').trim().isLength({ min: 1, max: 1000 }).withMessage('Comment must be 1 to 1,000 characters.'), controller.addComment);
router.post('/:id/comments/:commentId/delete', requireAuth, controller.deleteComment);
router.get('/:id', controller.show);

module.exports = router;
