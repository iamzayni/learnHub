const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { validateEnvironment, toSafeDatabaseError } = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const courseRoutes = require('./routes/courseRoutes');
const enrollmentRoutes = require('./routes/enrollmentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const errorHandler = require('./middleware/errorHandler');
const { uploadsDir } = require('./middleware/upload');

const app = express();

// Render and Vercel terminate TLS at their reverse proxies
app.set('trust proxy', 1);

function getAllowedOrigins() {
  const raw = process.env.CLIENT_URL || '';
  const parsed = raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (parsed.length > 0) {
    return parsed;
  }

  const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  return isProduction ? [] : ['http://localhost:5173'];
}

const allowedOrigins = getAllowedOrigins();

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without an Origin header (health checks, server-to-server, curl)
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.trim().replace(/\/+$/, '');
      if (allowedOrigins.includes('*') || allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(uploadsDir));

app.get('/', (_req, res) => {
  res.json({ success: true, message: 'LearnHub API is running' });
});

app.get('/api/health', async (_req, res) => {
  try {
    validateEnvironment();
    await connectDB();
    return res.json({ success: true, message: 'LearnHub API is running', dbConnected: true });
  } catch (err) {
    const safeErr = toSafeDatabaseError(err);
    console.error('Health check failed:', err.message);
    return res.status(500).json({
      success: false,
      message: safeErr.message,
      dbConnected: false,
    });
  }
});

async function ensureDatabaseReady(_req, _res, next) {
  try {
    validateEnvironment();
    await connectDB();
    return next();
  } catch (err) {
    console.error('Database initialization error:', err.message);
    return next(toSafeDatabaseError(err));
  }
}

app.use(ensureDatabaseReady);

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', enrollmentRoutes);

// Direct aliases for /courses, POST /enroll, and GET /my-courses
app.use('/courses', courseRoutes);
app.use('/', enrollmentRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found.`,
  });
});

app.use(errorHandler);

module.exports = app;
