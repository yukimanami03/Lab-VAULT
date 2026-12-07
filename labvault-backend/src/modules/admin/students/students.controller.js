const asyncHandler = require('../../../utils/asyncHandler');
const AppError = require('../../../utils/AppError');
const { STUDENT_ID_PATTERN } = require('../../../utils/validators');
const service = require('./students.service');

function studentIdParam(req) {
  const id = req.params.studentId;
  if (!STUDENT_ID_PATTERN.test(id)) throw AppError.badRequest('Invalid student ID');
  return id;
}

exports.list = asyncHandler(async (req, res) => {
  res.json(await service.listStudents(req.query));
});

exports.get = asyncHandler(async (req, res) => {
  res.json({ student: await service.getStudent(studentIdParam(req)) });
});

exports.block = asyncHandler(async (req, res) => {
  const student = await service.blockStudent(req.auth.id, studentIdParam(req), req.body);
  res.json({ message: 'Student blocked', student });
});

exports.unblock = asyncHandler(async (req, res) => {
  const student = await service.unblockStudent(req.auth.id, studentIdParam(req));
  res.json({ message: 'Student unblocked', student });
});

exports.remove = asyncHandler(async (req, res) => {
  await service.deleteStudent(req.auth.id, studentIdParam(req));
  res.json({ message: 'Student removed from the roster (borrow history is kept)' });
});
