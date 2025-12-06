const errorHandler = (err, req, res, next) => {
  console.error('Error Stack:', err.stack);
  
  // Default error response
  let error = {
    error: err.message || 'Internal Server Error',
    code: 'INTERNAL_ERROR',
    status: err.status || 500,
    ...(process.env.NODE_ENV === 'development' && { 
      stack: err.stack,
      details: err.details 
    })
  };

  // Handle specific error types
  switch (err.name) {
    case 'ValidationError':
      error.error = 'Validation failed';
      error.code = 'VALIDATION_ERROR';
      error.status = 400;
      if (err.details) {
        error.validationErrors = err.details;
      }
      break;

    case 'JsonWebTokenError':
      error.error = 'Invalid authentication token';
      error.code = 'TOKEN_INVALID';
      error.status = 401;
      break;

    case 'TokenExpiredError':
      error.error = 'Authentication token has expired';
      error.code = 'TOKEN_EXPIRED';
      error.status = 401;
      break;

    case 'CastError':
      error.error = 'Invalid data format';
      error.code = 'INVALID_DATA_FORMAT';
      error.status = 400;
      break;

    case 'SequelizeUniqueConstraintError':
    case 'unique_violation':
      error.error = 'Resource already exists';
      error.code = 'DUPLICATE_RESOURCE';
      error.status = 409;
      break;

    case 'SequelizeForeignKeyConstraintError':
    case 'foreign_key_violation':
      error.error = 'Referenced resource not found';
      error.code = 'FOREIGN_KEY_VIOLATION';
      error.status = 400;
      break;

    case 'SequelizeConnectionError':
    case 'connection_failure':
      error.error = 'Database connection error';
      error.code = 'DATABASE_ERROR';
      error.status = 500;
      break;

    case 'MulterError':
      error.error = 'File upload error';
      error.code = 'FILE_UPLOAD_ERROR';
      error.status = 400;
      if (err.code === 'LIMIT_FILE_SIZE') {
        error.error = 'File too large';
        error.code = 'FILE_TOO_LARGE';
      }
      break;

    case 'SyntaxError':
      if (err.type === 'entity.parse.failed') {
        error.error = 'Invalid JSON in request body';
        error.code = 'INVALID_JSON';
        error.status = 400;
      }
      break;

    default:
      // Handle pg error codes
      if (err.code) {
        switch (err.code) {
          case '23505': // unique_violation
            error.error = 'Resource already exists';
            error.code = 'DUPLICATE_RESOURCE';
            error.status = 409;
            break;
          case '23503': // foreign_key_violation
            error.error = 'Referenced resource not found';
            error.code = 'FOREIGN_KEY_VIOLATION';
            error.status = 400;
            break;
          case '23502': // not_null_violation
            error.error = 'Required field missing';
            error.code = 'REQUIRED_FIELD_MISSING';
            error.status = 400;
            break;
          case '23514': // check_violation
            error.error = 'Invalid data provided';
            error.code = 'INVALID_DATA';
            error.status = 400;
            break;
          default:
            console.error('Unhandled PostgreSQL error:', err.code, err.message);
        }
      }
  }

  // Add request ID for tracking
  error.requestId = req.id || 'unknown';
  error.timestamp = new Date().toISOString();

  // Don't expose sensitive information in production
  if (process.env.NODE_ENV === 'production') {
    delete error.stack;
    delete error.details;
  }

  res.status(error.status).json(error);
};

// Custom error classes
class AppError extends Error {
  constructor(message, status = 500, code = 'APP_ERROR') {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.isOperational = true;
  }
}

class ValidationError extends AppError {
  constructor(message, details = null) {
    super(message, 400, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
    this.details = details;
  }
}

class AuthenticationError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401, 'AUTHENTICATION_ERROR');
    this.name = 'AuthenticationError';
  }
}

class AuthorizationError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(message, 403, 'AUTHORIZATION_ERROR');
    this.name = 'AuthorizationError';
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND_ERROR');
    this.name = 'NotFoundError';
  }
}

class ConflictError extends AppError {
  constructor(message = 'Resource conflict') {
    super(message, 409, 'CONFLICT_ERROR');
    this.name = 'ConflictError';
  }
}

class RateLimitError extends AppError {
  constructor(message = 'Rate limit exceeded') {
    super(message, 429, 'RATE_LIMIT_ERROR');
    this.name = 'RateLimitError';
  }
}

module.exports = {
  errorHandler,
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError
};