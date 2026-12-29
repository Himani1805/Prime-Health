const express = require('express');
const hospitalRouter = express.Router();
const { registerHospital, getMyHospital } = require('../controllers/hospital.controller.js');
const { protect } = require('../middlewares/auth.middleware.js');

// Route: POST /api/hospitals/register (Public - No auth required)
hospitalRouter.post('/register', registerHospital);

// Route: GET /api/hospitals/me - the logged-in user's hospital
hospitalRouter.get('/me', protect, getMyHospital);

module.exports = hospitalRouter;
