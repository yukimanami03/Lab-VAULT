const AppError = require('../utils/AppError');
const env = require('../config/env');

// Every error ends up here. Response shape: { message, errors? }
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message, ...(err.errors ? { errors: err.errors } : {}) });
  }
  if (err.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? `Photo is too large (max ${Math.round(env.maxUploadBytes / 1024 / 1024)} MB)`
      : `Upload error: ${err.message}`;
    return res.status(400).json({ message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body is not valid JSON' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large' });
  }

  // MySQL errors that mean "the client asked for something the data does not allow"
  switch (err.code) {
    case 'ER_DUP_ENTRY':
      return res.status(409).json({ message: 'That record already exists' });
    case 'ER_NO_REFERENCED_ROW_2':
      return res.status(400).json({ message: 'A referenced record does not exist' });
    case 'ER_ROW_IS_REFERENCED_2':
      return res.status(409).json({ message: 'That record is still in use and cannot be removed' });
    case 'ER_CHECK_CONSTRAINT_VIOLATED':
      return res.status(400).json({ message: 'A value breaks a database rule' });
    default:
      break;
  }

  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
  return res.status(500).json({
    message: 'Something went wrong on the server',
    ...(env.nodeEnv !== 'production' ? { debug: err.message } : {}),
  });
}

module.exports = errorHandler;
