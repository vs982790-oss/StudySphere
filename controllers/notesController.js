const fs = require('fs/promises');
const path = require('path');
const { validationResult } = require('express-validator');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const PAGE_SIZE = 9;
const safePage = (value) => Math.max(1, Number.parseInt(value, 10) || 1);

exports.home = asyncHandler(async (_req, res) => {
  const [notesCount, studentsCount, downloadRows, trending, recent] = await Promise.all([
    Post.countDocuments(), User.countDocuments(), Post.aggregate([{ $group: { _id: null, total: { $sum: '$downloads' } } }]),
    Post.find().sort({ downloads: -1, createdAt: -1 }).limit(3).populate('userId', 'name'),
    Post.find().sort({ createdAt: -1 }).limit(3).populate('userId', 'name')
  ]);
  res.render('home', { title: 'Study smarter, together', stats: { notes: notesCount, students: studentsCount, downloads: downloadRows[0]?.total || 0 }, trending, recent });
});

exports.dashboard = asyncHandler(async (req, res) => {
  const user = await User.findById(req.session.userId);
  const [shared, available, recent, subjects] = await Promise.all([
    Post.countDocuments({ userId: user._id }), Post.countDocuments(),
    Post.find().sort({ createdAt: -1 }).limit(4).populate('userId', 'name'),
    Post.aggregate([{ $group: { _id: '$subject', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 6 }])
  ]);
  res.render('dashboard', { title: 'Your dashboard', user, shared, available, recent, subjects });
});

exports.explore = asyncHandler(async (req, res) => {
  const page = safePage(req.query.page);
  const filter = {};
  const search = (req.query.q || '').trim().slice(0, 100);
  const subject = (req.query.subject || '').trim().slice(0, 80);
  const semester = Number.parseInt(req.query.semester, 10);
  if (search) filter.$or = [{ title: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }, { subject: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }];
  if (subject) filter.subject = subject;
  if (semester >= 1 && semester <= 12) filter.semester = semester;
  const [notes, total, subjects] = await Promise.all([
    Post.find(filter).sort(req.query.sort === 'popular' ? { downloads: -1, createdAt: -1 } : { createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).populate('userId', 'name course'),
    Post.countDocuments(filter), Post.distinct('subject')
  ]);
  res.render('explore', { title: 'Explore notes', notes, subjects, filters: { q: search, subject, semester: req.query.semester || '' }, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), total });
});

exports.showUpload = (_req, res) => res.render('note-form', { title: 'Share notes', note: null, action: '/notes', submitLabel: 'Publish notes' });

exports.create = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty() || !req.file) {
    if (req.file) await fs.unlink(req.file.path).catch(() => {});
    req.flash('error', errors.array().map((e) => e.msg).join(' ') || 'Choose a PDF file to upload.');
    return res.redirect('/notes/new');
  }
  const signature = await fs.open(req.file.path, 'r');
  const header = Buffer.alloc(5);
  await signature.read(header, 0, 5, 0);
  await signature.close();
  if (header.toString() !== '%PDF-') {
    await fs.unlink(req.file.path).catch(() => {});
    req.flash('error', 'The selected file is not a valid PDF.');
    return res.redirect('/notes/new');
  }
  await Post.create({ title: req.body.title, subject: req.body.subject, semester: Number(req.body.semester), description: req.body.description || '', fileName: path.basename(req.file.originalname).slice(0, 150), filePath: req.file.filename, userId: req.session.userId });
  req.flash('success', 'Your notes are now available to the community.');
  res.redirect('/my-posts');
});

exports.show = asyncHandler(async (req, res) => {
  const note = await Post.findById(req.params.id).populate('userId', 'name course semester');
  if (!note) return res.status(404).render('error', { title: 'Notes not found', message: 'These notes may have been removed.' });
  const comments = await Comment.find({ postId: note._id }).sort({ createdAt: 1 }).populate('userId', 'name');
  res.render('note-detail', { title: note.title, note, comments });
});

exports.download = asyncHandler(async (req, res, next) => {
  const note = await Post.findById(req.params.id);
  if (!note) return res.status(404).render('error', { title: 'Notes not found', message: 'These notes may have been removed.' });
  const filePath = path.join(__dirname, '..', 'public', 'uploads', path.basename(note.filePath));
  try { await fs.access(filePath); } catch { return res.status(404).render('error', { title: 'File unavailable', message: 'The PDF file could not be found.' }); }
  if (req.query.download === '1') {
    await Post.updateOne({ _id: note._id }, { $inc: { downloads: 1 } });
    return res.download(filePath, note.fileName, (err) => { if (err && !res.headersSent) next(err); });
  }
  res.type('application/pdf').sendFile(filePath, (err) => { if (err && !res.headersSent) next(err); });
});

exports.addComment = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array().map((e) => e.msg).join(' '));
    return res.redirect(`/notes/${req.params.id}`);
  }
  const note = await Post.findById(req.params.id);
  if (!note) return res.status(404).render('error', { title: 'Notes not found', message: 'These notes may have been removed.' });
  await Comment.create({ postId: note._id, userId: req.session.userId, comment: req.body.comment });
  res.redirect(`/notes/${note._id}#comments`);
});

exports.deleteComment = asyncHandler(async (req, res) => {
  await Comment.deleteOne({ _id: req.params.commentId, postId: req.params.id, userId: req.session.userId });
  res.redirect(`/notes/${req.params.id}#comments`);
});

exports.myPosts = asyncHandler(async (req, res) => {
  const notes = await Post.find({ userId: req.session.userId }).sort({ updatedAt: -1 });
  res.render('my-posts', { title: 'My posts', notes });
});

exports.showEdit = asyncHandler(async (req, res) => {
  const note = await Post.findOne({ _id: req.params.id, userId: req.session.userId });
  if (!note) return res.status(404).render('error', { title: 'Notes not found', message: 'You can only edit notes you have shared.' });
  res.render('note-form', { title: 'Edit notes', note, action: `/my-posts/${note._id}`, submitLabel: 'Save changes' });
});

exports.update = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) { req.flash('error', errors.array().map((e) => e.msg).join(' ')); return res.redirect(`/my-posts/${req.params.id}/edit`); }
  const note = await Post.findOne({ _id: req.params.id, userId: req.session.userId });
  if (!note) return res.status(404).render('error', { title: 'Notes not found', message: 'You can only edit notes you have shared.' });
  note.title = req.body.title; note.subject = req.body.subject; note.semester = Number(req.body.semester); note.description = req.body.description || ''; note.updatedAt = new Date();
  await note.save();
  req.flash('success', 'Your notes were updated.');
  res.redirect('/my-posts');
});

exports.remove = asyncHandler(async (req, res) => {
  const note = await Post.findOneAndDelete({ _id: req.params.id, userId: req.session.userId });
  if (!note) return res.status(404).render('error', { title: 'Notes not found', message: 'You can only remove notes you have shared.' });
  await Promise.all([fs.unlink(path.join(__dirname, '..', 'public', 'uploads', path.basename(note.filePath))).catch(() => {}), Comment.deleteMany({ postId: note._id })]);
  req.flash('success', 'The notes and their comments were removed.');
  res.redirect('/my-posts');
});

exports.profile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.session.userId);
  const notesCount = await Post.countDocuments({ userId: user._id });
  res.render('profile', { title: 'Your profile', user, notesCount });
});
