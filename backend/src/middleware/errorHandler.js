import { env } from '../config/env.js';

// Central error handler. Internal details (stack traces, database errors)
// are logged on the server and never sent to the client in production.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;
  const isServerError = status >= 500;

  if (isServerError) {
    console.error(err);
  }

  res.status(status).json({
    message: isServerError && env.isProduction ? 'Something went wrong on the server.' : err.message,
    ...(env.isProduction ? {} : { stack: err.stack }),
  });
}
