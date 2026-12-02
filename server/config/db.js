const mongoose = require('mongoose');

let cached = global.__learnHubDbCache;
if (!cached) {
  cached = global.__learnHubDbCache = { conn: null, promise: null };
}

/**
 * Connect to MongoDB using the configured MONGO_URI, reusing cached connections across serverless invocations.
 */
async function connectDB() {
  const configuredUri = process.env.MONGO_URI?.trim();
  const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

  if (!configuredUri && isProduction) {
    throw new Error('MONGO_URI environment variable is required in production.');
  }

  if (mongoose.connection.readyState === 1 && cached.conn) {
    return cached.conn;
  }

  if (mongoose.connection.readyState === 0) {
    cached.conn = null;
    cached.promise = null;
  }

  if (!cached.promise) {
    const uri = configuredUri || 'mongodb://127.0.0.1:27017/learnhub';
    cached.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
      })
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
      })
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

module.exports = connectDB;
