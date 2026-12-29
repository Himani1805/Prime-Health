const User = require('../models/user.model.js');
const sendEmail = require('../utils/sendEmail');
const { uploadOptionalImage, uploadToCloudinary } = require('../config/cloudinary.js');
const { frontendUrl } = require('../utils/origins.js');
const { httpError, text, generatePassword } = require('../utils/helpers.js');

const STAFF_ROLES = ['HOSPITAL_ADMIN', 'DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST'];
const PUBLIC_FIELDS = '-password -resetPasswordToken -resetPasswordExpire';

const assertStaffRole = (role) => {
  if (!STAFF_ROLES.includes(role)) throw httpError('Please choose a valid staff role');
};

exports.createUser = async (req, res, next) => {
  try {
    const body = req.body || {};
    const firstName = text(body.firstName);
    const lastName = text(body.lastName);
    const email = text(body.email).toLowerCase();
    const role = text(body.role);

    if (!firstName || !lastName || !email || !role) throw httpError('Please provide all required fields');
    assertStaffRole(role);
    if (await User.exists({ email })) throw httpError('User with this email already exists');

    const tempPassword = generatePassword();
    const user = await User.create({
      firstName,
      lastName,
      email,
      password: tempPassword,
      role,
      tenantId: req.user.tenantId,
      status: 'ACTIVE',
      profilePicture: await uploadOptionalImage(req.file),
      department: text(body.department),
      phone: text(body.phone),
      gender: text(body.gender),
    });

    sendEmail({
      email: user.email,
      subject: 'Prime Health - Account Created',
      message: `Hello ${firstName},\n\nYou have been added to Prime Health by your administrator.\n\nRole: ${role}\nEmail: ${email}\nTemporary password: ${tempPassword}\n\nSign in at ${frontendUrl}/login`,
    }).catch((err) => console.error('Staff email failed:', err.message));

    res.status(201).json({
      success: true,
      message: `User ${role} created successfully.`,
      data: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
        tempPassword,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateProfilePicture = async (req, res, next) => {
  try {
    if (!req.file) throw httpError('Please upload a file');
    const isAdmin = ['HOSPITAL_ADMIN', 'SUPER_ADMIN'].includes(req.user.role);
    if (!isAdmin && String(req.user._id) !== req.params.id) {
      throw httpError('You can only update your own photo', 403);
    }

    const user = await User.findOne({ _id: req.params.id, tenantId: req.user.tenantId });
    if (!user) throw httpError('User not found', 404);

    const result = await uploadToCloudinary(req.file);
    user.profilePicture = result.secure_url;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile picture updated successfully',
      data: { _id: user._id, firstName: user.firstName, profilePicture: user.profilePicture },
    });
  } catch (error) {
    next(error);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const query = { tenantId: req.user.tenantId };
    const role = text(req.query.role);
    if (role) query.role = role;

    const users = await User.find(query).select(PUBLIC_FIELDS).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const body = req.body || {};
    const user = await User.findOne({ _id: req.params.id, tenantId: req.user.tenantId });
    if (!user) throw httpError('User not found', 404);
    if (user.role === 'SUPER_ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      throw httpError('You cannot edit this user', 403);
    }

    for (const field of ['firstName', 'lastName', 'email']) {
      const value = text(body[field]);
      if (value) user[field] = field === 'email' ? value.toLowerCase() : value;
    }
    for (const field of ['phone', 'department', 'gender']) {
      if (body[field] !== undefined) user[field] = text(body[field]);
    }

    const role = text(body.role);
    if (role && role !== user.role) {
      assertStaffRole(role);
      if (String(user._id) === String(req.user._id)) throw httpError('You cannot change your own role');
      user.role = role;
    }

    const image = await uploadOptionalImage(req.file);
    if (image) user.profilePicture = image;

    await user.save();
    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: await User.findById(user._id).select(PUBLIC_FIELDS),
    });
  } catch (error) {
    next(error);
  }
};
