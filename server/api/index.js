const app = require('../app');
const connectDB = require('../config/db');

function validateEnvironment() {
  const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const jwtSecret = process.env.JWT_SECRET?.trim();

  if (!jwtSecret || (isProduction && jwtSecret === 'your_jwt_secret_here')) {
    throw new Error('A valid JWT_SECRET environment variable must be configured.');
  }

  if (isProduction && !process.env.MONGO_URI?.trim()) {
    throw new Error('MONGO_URI environment variable is required in production.');
  }
}

/**
 * Vercel serverless entry point for the LearnHub Express API.
 */
module.exports = async function handler(req, res) {
  try {
    validateEnvironment();
    await connectDB();
    return app(req, res);
  } catch (err) {
    console.error('Serverless handler error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Server configuration or database connection error.',
    });
  }
};
