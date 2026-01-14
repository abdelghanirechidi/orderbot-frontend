const winston = require('winston');

const { combine, timestamp, printf, colorize, errors } = winston.format;

// Safe JSON stringify that handles circular references
const safeStringify = (obj) => {
  const seen = new WeakSet();
  return JSON.stringify(obj, (key, value) => {
    // Skip circular references
    if (typeof value === 'object' && value !== null) {
      if (seen.has(value)) {
        return '[Circular]';
      }
      seen.add(value);
    }
    // Skip axios request/response objects
    if (key === 'request' || key === 'response' || key === 'config') {
      if (value && typeof value === 'object' && ('headers' in value || 'socket' in value)) {
        return '[HTTP Object]';
      }
    }
    // Handle Error objects
    if (value instanceof Error) {
      return {
        message: value.message,
        name: value.name,
        code: value.code,
      };
    }
    return value;
  });
};

// Custom log format
const logFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
  let log = `${timestamp} [${level}]: ${message}`;

  if (Object.keys(meta).length > 0) {
    try {
      log += ` ${safeStringify(meta)}`;
    } catch (e) {
      log += ' [Unable to stringify meta]';
    }
  }

  if (stack) {
    log += `\n${stack}`;
  }

  return log;
});

// Create logger
const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    errors({ stack: true }),
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    logFormat
  ),
  transports: [
    // Console transport
    new winston.transports.Console({
      format: combine(
        colorize(),
        logFormat
      ),
    }),
  ],
});

// Add file transport in production
if (process.env.NODE_ENV === 'production') {
  logger.add(new winston.transports.File({
    filename: 'logs/error.log',
    level: 'error',
  }));
  logger.add(new winston.transports.File({
    filename: 'logs/combined.log',
  }));
}

module.exports = logger;
