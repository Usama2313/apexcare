const errorHandler = (err, req, res, next) => {
  console.error('Error:', err.message);
  console.error(err.stack);

  if (err.name === 'ValidationError') {
    return res.status(400).json({ success: false, message: err.message });
  }

  if (err.message && err.message.includes('UNIQUE constraint failed')) {
    const field = err.message.split('.')[1] || 'field';
    return res.status(409).json({ success: false, message: `A record with this ${field} already exists.` });
  }

  return res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error'
  });
};

module.exports = errorHandler;
