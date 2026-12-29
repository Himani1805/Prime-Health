require('dotenv').config({ quiet: true });

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');

const { connectGlobalDB } = require('./src/config/db.js');
const { allowedOrigins, isHosted } = require('./src/utils/origins.js');
const seedDemo = require('./src/utils/seedDemo.js');
const errorHandler = require('./src/middlewares/error.middleware.js');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1);
app.use(helmet());
app.use(compression());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (!isHosted && process.env.NODE_ENV === 'development') app.use(morgan('dev'));

app.get('/', (req, res) => {
  res.json({
    message: 'Prime Health API is running',
    database: mongoose.connection.readyState === 1 ? 'Connected to MongoDB' : 'Disconnected',
    endpoints: { health: '/api/health' },
  });
});

app.get('/api/health', (req, res) => {
  const up = mongoose.connection.readyState === 1;
  res.status(up ? 200 : 503).json({ status: up ? 'UP' : 'DOWN', timestamp: new Date(), uptime: process.uptime() });
});

app.use('/api/auth', require('./src/routes/auth.route.js'));
app.use('/api/hospitals', require('./src/routes/hospital.route.js'));
app.use('/api/users', require('./src/routes/user.route.js'));
app.use('/api/patients', require('./src/routes/patient.route.js'));
app.use('/api/prescriptions', require('./src/routes/prescription.route.js'));
app.use('/api/appointments', require('./src/routes/appointment.route.js'));
app.use('/api/dashboard', require('./src/routes/dashboard.route.js'));
app.use('/api/prescription-templates', require('./src/routes/prescriptionTemplate.route.js'));

app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(errorHandler);

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is not defined in environment variables.');
    process.exit(1);
  }
  await connectGlobalDB();
  try {
    await seedDemo();
  } catch (error) {
    console.error('Demo seeding failed:', error.message);
  }
  app.listen(PORT, () => console.log(`Prime Health server running on port ${PORT}`));
};

startServer();
