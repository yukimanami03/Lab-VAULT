const asyncHandler = require('../../utils/asyncHandler');
const service = require('./auth.service');

exports.status = asyncHandler(async (_req, res) => {
  res.json(await service.getAuthStatus());
});

exports.setupAdmin = asyncHandler(async (req, res) => {
  res.status(201).json(await service.setupAdmin(req.body));
});

exports.checkStudentId = asyncHandler(async (req, res) => {
  res.json(await service.checkStudentId(req.query.studentId));
});

exports.registerStudent = asyncHandler(async (req, res) => {
  res.status(201).json(await service.registerStudent(req.body));
});

exports.loginStudent = asyncHandler(async (req, res) => {
  res.json(await service.loginStudent(req.body));
});

exports.loginAdmin = asyncHandler(async (req, res) => {
  res.json(await service.loginAdmin(req.body));
});

exports.me = asyncHandler(async (req, res) => {
  res.json({ user: await service.getCurrentUser(req.auth) });
});
