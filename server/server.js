const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const app = require('./app');
const connectDB = require('./config/db');
const { validateEnvironment } = require('./config/env');

const PORT = process.env.PORT || 5000;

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

if (!process.env.VERCEL) {
  startServer();
}

module.exports = app;
