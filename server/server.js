const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const authRoutes = require('./routes/auth');
const unitRoutes = require('./routes/units');
const candidateRoutes = require('./routes/candidates');
const attendanceRoutes = require('./routes/attendance');

const app = express();

connectDB();

// In production on Render, frontend and backend share the same origin
// so CORS is only needed for local development
const isProduction = process.env.NODE_ENV === 'production';

if (!isProduction) {
  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ''))) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );
}

app.use(express.json());

// API routes
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'SSF Puthoor Sector API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/units', unitRoutes);
app.use('/api/candidates', candidateRoutes);
app.use('/api/attendance', attendanceRoutes);

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'Internal server error.' });
});

// Serve React static build in production
if (isProduction) {
  const clientBuildPath = path.resolve(__dirname, '..', 'client', 'dist');
  app.use(express.static(clientBuildPath));
  // All non-API routes serve index.html (React Router handles the rest)
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`SSF Puthoor Sector server running on port ${PORT}`);
});
