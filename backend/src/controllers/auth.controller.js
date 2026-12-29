const crypto = require('crypto');
const User = require('../models/user.model.js');
const Hospital = require('../models/hospital.model.js');
const generateToken = require('../utils/generateToken');
const sendEmail = require('../utils/sendEmail');
const { frontendUrl } = require('../utils/origins.js');
const { httpError, text } = require('../utils/helpers.js');

const publicUser = async (user) => {
  const hospital = await Hospital.findOne({ tenantId: user.tenantId }, 'name').lean();
  return {
    _id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
    department: user.department,
    profilePicture: user.profilePicture,
    hospitalName: hospital?.name || '',
  };
};

/**
 * @desc    Auth user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
exports.loginUser = async (req, res, next) => {
  try {
    const email = text(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) throw httpError('Please provide an email and password');

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) throw httpError('Invalid credentials', 401);
    if (user.status !== 'ACTIVE') throw httpError('Your account is inactive.', 403);

    res.status(200).json({
      success: true,
      token: generateToken(user._id, user.role, user.tenantId),
      user: await publicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current logged in user
 * @route   GET /api/auth/me
 * @access  Private
 */
exports.getMe = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, data: await publicUser(req.user) });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Forgot Password
 * @route   POST /api/auth/forgotpassword
 * @access  Public
 */
exports.forgotPassword = async (req, res, next) => {
  try {
    const email = text(req.body?.email).toLowerCase();
    if (!email) throw httpError('Please provide an email');

    const user = await User.findOne({ email });
    if (!user) throw httpError('There is no user with that email', 404);

    const resetToken = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${frontendUrl}/reset-password/${resetToken}`;
    try {
      await sendEmail({
        email: user.email,
        subject: 'Prime Health - Reset your password',
        message: `We received a request to reset your Prime Health password.\n\nOpen this link to choose a new password (valid for 10 minutes):\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
      });
      res.status(200).json({ success: true, data: 'Email sent' });
    } catch (err) {
      console.error('Reset email failed:', err.message);
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      throw httpError('We could not send a reset email to this address.', 503);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reset Password
 * @route   PUT /api/auth/resetpassword/:resettoken
 * @access  Public
 */
exports.resetPassword = async (req, res, next) => {
  try {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6) throw httpError('Password must be at least 6 characters');

    const resetPasswordToken = crypto.createHash('sha256').update(req.params.resettoken).digest('hex');
    const user = await User.findOne({ resetPasswordToken, resetPasswordExpire: { $gt: Date.now() } });
    if (!user) throw httpError('This reset link is invalid or has expired');

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      token: generateToken(user._id, user.role, user.tenantId),
      user: await publicUser(user),
    });
  } catch (error) {
    next(error);
  }
};
