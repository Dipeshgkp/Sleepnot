function errorHandler(err, req, res, next) {
  // Log server-side for diagnostics
  console.error(`[Error] ${req.method} ${req.url}:`, err.message || err);

  // Zod validation error
  if (err.name === 'ZodError') {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.errors ? err.errors.map(e => ({ path: e.path.join('.'), message: e.message })) : err.message,
    });
  }

  // Mongoose invalid ObjectId cast error -> 404 not found
  if (err.name === 'CastError') {
    return res.status(404).json({
      error: 'Resource not found',
    });
  }

  // CORS rejection error
  if (err.message && err.message.includes('CORS error')) {
    return res.status(403).json({
      error: err.message,
    });
  }

  const status = err.statusCode || err.status || 500;
  const message = (status === 500 && process.env.NODE_ENV === 'production')
    ? 'An unexpected error occurred'
    : (err.message || 'Internal server error');

  res.status(status).json({
    error: message,
    ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {}),
  });
}

module.exports = { errorHandler };
