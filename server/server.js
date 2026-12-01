const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

function validateEnvironment() {
  const isProduction = process.env.NODE_ENV === 'production';
  const jwtSecret = process.env.JWT_SECRET?.trim();

  if (!jwtSecret || (isProduction && jwtSecret === 'your_jwt_secret_here')) {
    throw new Error('A valid JWT_SECRET environment variable must be configured.');
  }

  if (isProduction && !process.env.MONGO_URI?.trim()) {
    throw new Error('MONGO_URI environment variable is required in production.');
  }

  if (isProduction && !process.env.CLIENT_URL?.trim()) {
    console.warn('Warning: CLIENT_URL is not set; browser CORS requests will be blocked.');
  }
}

async function startServer() {
  try {
    validateEnvironment();
    await connectDB();
    app.listen(PORT, () => {
      console.log(`LearnHub server listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
