const { uploadOptionalImage } = require('../config/cloudinary.js');
const { httpError, text, escapeRegex, generateId, patientScope, findDoctor } = require('../utils/helpers.js');

/**
 * @desc    Register a new Patient (Tenant Specific)
 * @route   POST /api/patients/register
 * @access  Private (Admin, Receptionist, Doctor)
 */
exports.registerPatient = async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = text(body.name);
    const contactNumber = text(body.contactNumber);
    if (!name || !contactNumber) throw httpError('Name and Contact Number are required');

    let doctor = null;
    if (text(body.assignedDoctor)) {
      doctor = await findDoctor(req, text(body.assignedDoctor));
      if (!doctor) throw httpError('Selected doctor was not found', 404);
    } else if (req.user.role === 'DOCTOR') {
      doctor = req.user;
    }

    const Patient = req.tenantDB.model('Patient');
    const patient = await Patient.create({
      name,
      contactNumber,
      dateOfBirth: text(body.dateOfBirth) || undefined,
      gender: text(body.gender) || undefined,
      bloodGroup: text(body.bloodGroup),
      address: text(body.address),
      emergencyContact: typeof body.emergencyContact === 'object' ? body.emergencyContact : undefined,
      patientType: text(body.patientType) || 'OPD',
      assignedDoctor: doctor?._id,
      department: text(body.department) || doctor?.department || '',
      profilePicture: await uploadOptionalImage(req.file),
      tenantId: req.user.tenantId,
      patientId: generateId('P'),
    });

    res.status(201).json({ success: true, message: 'Patient registered successfully', data: patient });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all patients (Search & Filter)
 * @route   GET /api/patients
 * @access  Private
 */
exports.getPatients = async (req, res, next) => {
  try {
    const search = text(req.query.search);
    const patientType = text(req.query.patientType);
    const query = patientScope(req.user);

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      query.$or = [{ name: pattern }, { contactNumber: pattern }, { patientId: pattern }];
    }
    if (patientType) query.patientType = patientType;

    const patients = await req.tenantDB.model('Patient').find(query).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, count: patients.length, data: patients });
  } catch (error) {
    next(error);
  }
};
