const crypto = require('crypto');
const User = require('../models/user.model.js');

const httpError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

const text = (value) => (typeof value === 'string' ? value.trim() : '');

const isObjectId = (value) => /^[0-9a-fA-F]{24}$/.test(String(value));

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const generateId = (prefix) =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

const generatePassword = () => `${crypto.randomBytes(6).toString('base64url')}@1a`;

/** Doctors see patients assigned to them or belonging to their department. */
const patientScope = (user) => {
  const scope = { tenantId: user.tenantId };
  if (user.role === 'DOCTOR') {
    const visible = [{ assignedDoctor: user._id }];
    if (user.department) visible.push({ department: user.department });
    scope.$and = [{ $or: visible }];
  }
  return scope;
};

const findPatient = (req, id) => {
  const Patient = req.tenantDB.model('Patient');
  const key = isObjectId(id) ? { _id: id } : { patientId: text(id) };
  return Patient.findOne({ ...key, tenantId: req.user.tenantId });
};

const findDoctor = (req, id) => {
  if (!isObjectId(id)) return null;
  return User.findOne({ _id: id, tenantId: req.user.tenantId, role: 'DOCTOR' });
};

/** Users live in the global database, so doctors are attached manually. */
const withDoctors = async (records) => {
  const ids = [...new Set(records.map((r) => String(r.doctor)))];
  const doctors = ids.length ? await User.find({ _id: { $in: ids } }, 'firstName lastName department').lean() : [];
  const byId = new Map(doctors.map((d) => [String(d._id), d]));
  return records.map((r) => ({
    ...r,
    doctor: byId.get(String(r.doctor)) || { firstName: 'Unknown', lastName: 'Doctor' },
  }));
};

const cleanMedicines = (medicines) => {
  if (!Array.isArray(medicines) || medicines.length === 0) {
    throw httpError('At least one medicine is required');
  }
  return medicines.map((m) => ({
    name: text(m?.name),
    dosage: text(m?.dosage),
    frequency: text(m?.frequency),
    duration: text(m?.duration),
    instructions: text(m?.instructions),
  }));
};

module.exports = {
  httpError,
  text,
  isObjectId,
  escapeRegex,
  generateId,
  generatePassword,
  patientScope,
  findPatient,
  findDoctor,
  withDoctors,
  cleanMedicines,
};
