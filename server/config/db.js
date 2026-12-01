const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the configured MONGO_URI.
 */
async function connectDB() {
  const configuredUri = process.env.MONGO_URI?.trim();
  const isProduction = process.env.NODE_ENV === 'production';

  if (!configuredUri && isProduction) {
    throw new Error('MONGO_URI environment variable is required in production.');
  }

  const uri = configuredUri || 'mongodb://127.0.0.1:27017/learnhub';
  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

module.exports = connectDB;
