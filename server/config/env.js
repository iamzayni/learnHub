/**
 * Validate required runtime environment variables before serving requests.
 */
function validateEnvironment() {
  const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const jwtSecret = process.env.JWT_SECRET?.trim();

  if (!jwtSecret || (isProduction && jwtSecret === 'your_jwt_secret_here')) {
    const err = new Error('Server configuration error: JWT_SECRET is missing or invalid.');
    err.exposeSafe = true;
    throw err;
  }

  if (isProduction && !process.env.MONGO_URI?.trim()) {
    const err = new Error('Server configuration error: MONGO_URI is missing.');
    err.exposeSafe = true;
    throw err;
  }

  if (isProduction && !process.env.CLIENT_URL?.trim()) {
    console.warn('Warning: CLIENT_URL is not set; browser CORS requests will be blocked.');
  }
}

/**
 * Convert raw database connection/startup errors into safe client-facing diagnostics without exposing secrets.
 */
function toSafeDatabaseError(err) {
  if (err?.exposeSafe) {
    return err;
  }

  const msg = String(err?.message || '');
  let safeMessage = 'Database connection failed.';

  if (/bad auth|authentication failed/i.test(msg)) {
    safeMessage = 'Database authentication failed: check MongoDB Atlas username and password in MONGO_URI.';
  } else if (err?.name === 'MongooseServerSelectionError' || /timed out|ETIMEDOUT|ENOTFOUND/i.test(msg)) {
    safeMessage = 'Database connection failed: check MongoDB Atlas Network Access (allow 0.0.0.0/0) and cluster URI.';
  }

  const wrapped = new Error(safeMessage);
  wrapped.statusCode = 500;
  wrapped.exposeSafe = true;
  return wrapped;
}

module.exports = { validateEnvironment, toSafeDatabaseError };
