const Hospital = require('../models/hospital.model.js');
const User = require('../models/user.model.js');
const sendEmail = require('../utils/sendEmail');
const { frontendUrl } = require('../utils/origins.js');
const { httpError, text, generatePassword } = require('../utils/helpers.js');

/**
 * @desc    Register a new hospital (Tenant) and auto-create Admin
 * @route   POST /api/hospitals/register
 * @access  Public
 */
exports.registerHospital = async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = text(body.name);
    const address = text(body.address);
    const contactNumber = text(body.contactNumber);
    const adminEmail = text(body.adminEmail).toLowerCase();
    const licenseNumber = text(body.licenseNumber);
    const chosenPassword = typeof body.password === 'string' ? body.password : '';

    if (!name || !address || !contactNumber || !adminEmail || !licenseNumber) {
      throw httpError('Please provide all required fields: name, address, contactNumber, adminEmail, licenseNumber');
    }
    if (chosenPassword && chosenPassword.length < 6) throw httpError('Password must be at least 6 characters');

    if (await User.exists({ email: adminEmail })) {
      throw httpError('A user with this email address already exists.');
    }
    if (await Hospital.exists({ $or: [{ licenseNumber }, { adminEmail }] })) {
      throw httpError('Hospital with this License Number or Admin Email already exists.');
    }

    const hospital = await Hospital.create({
      name,
      address,
      contactNumber,
      adminEmail,
      licenseNumber,
      status: 'ACTIVE',
    });

    const password = chosenPassword || generatePassword();
    try {
      await User.create({
        firstName: 'Admin',
        lastName: hospital.name,
        email: adminEmail,
        password,
        role: 'HOSPITAL_ADMIN',
        tenantId: hospital.tenantId,
        status: 'ACTIVE',
      });
    } catch (userError) {
      await Hospital.findByIdAndDelete(hospital._id);
      throw userError;
    }

    sendEmail({
      email: adminEmail,
      subject: 'Prime Health - Hospital Registration Successful',
      message: `Welcome to Prime Health!\n\n${hospital.name} has been registered.\nTenant ID: ${hospital.tenantId}\nAdmin email: ${adminEmail}\n${chosenPassword ? '' : `Temporary password: ${password}\n`}\nSign in at ${frontendUrl}/login`,
    }).catch((err) => console.error('Registration email failed:', err.message));

    res.status(201).json({
      success: true,
      message: 'Hospital registered successfully.',
      data: {
        hospital,
        adminCredentials: { email: adminEmail, ...(chosenPassword ? {} : { password }) },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get the current user's hospital
 * @route   GET /api/hospitals/me
 * @access  Private
 */
exports.getMyHospital = async (req, res, next) => {
  try {
    const hospital = await Hospital.findOne({ tenantId: req.user.tenantId });
    if (!hospital) throw httpError('Hospital not found', 404);
    res.status(200).json({ success: true, data: hospital });
  } catch (error) {
    next(error);
  }
};
