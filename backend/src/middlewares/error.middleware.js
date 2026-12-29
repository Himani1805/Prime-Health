const { isHosted } = require('../utils/origins.js');

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Server Error';

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    statusCode = 400;
    message = `This ${Object.keys(err.keyValue || {})[0] || 'value'} is already in use`;
  } else if (err.name === 'MulterError' || err.type === 'entity.parse.failed') {
    statusCode = 400;
  } else if (statusCode >= 500 && !err.statusCode) {
    console.error(err.stack);
    if (isHosted) message = 'Something went wrong. Please try again later.';
  }

  res.status(statusCode).json({ success: false, message });
};

module.exports = errorHandler;
