const { httpError, text, isObjectId, findPatient, findDoctor, withDoctors } = require('../utils/helpers.js');

const parseDate = (value) => {
  const date = new Date(text(value));
  if (Number.isNaN(date.getTime())) throw httpError('Please provide a valid date');
  return date;
};

/**
 * @desc    Book a new Appointment
 * @route   POST /api/appointments/book
 * @access  Private (Receptionist, Admin, Doctor)
 */
exports.bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, patientId, date, timeSlot, reason } = req.body || {};
    if (!doctorId || !patientId || !date || !text(timeSlot)) {
      throw httpError('Doctor, Patient, Date, and Time Slot are required');
    }

    const Appointment = req.tenantDB.model('Appointment');
    const appointmentDate = parseDate(date);
    const [patient, doctor] = await Promise.all([findPatient(req, patientId), findDoctor(req, doctorId)]);
    if (!patient) throw httpError(`Patient with ID '${patientId}' not found.`, 404);
    if (!doctor) throw httpError('Selected doctor was not found', 404);

    const slot = { tenantId: req.user.tenantId, doctor: doctor._id, appointmentDate, timeSlot: text(timeSlot) };
    if (await Appointment.exists({ ...slot, status: 'Scheduled' })) {
      throw httpError('This time slot is already booked for the selected doctor.');
    }

    const appointment = await Appointment.create({
      ...slot,
      patient: patient._id,
      reason: text(reason),
      status: 'Scheduled',
    });

    if (!patient.assignedDoctor) {
      patient.assignedDoctor = doctor._id;
      if (!patient.department && doctor.department) patient.department = doctor.department;
      await patient.save();
    }

    res.status(201).json({ success: true, message: 'Appointment booked successfully', data: appointment });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get Appointments (Filter by Date/Doctor)
 * @route   GET /api/appointments
 * @access  Private
 */
exports.getAppointments = async (req, res, next) => {
  try {
    const date = text(req.query.date);
    const doctorId = text(req.query.doctorId);
    const query = { tenantId: req.user.tenantId };

    if (date) query.appointmentDate = parseDate(date);
    if (req.user.role === 'DOCTOR') query.doctor = req.user._id;
    else if (doctorId) {
      if (!isObjectId(doctorId)) throw httpError('Invalid doctor ID');
      query.doctor = doctorId;
    }

    const records = await req.tenantDB
      .model('Appointment')
      .find(query)
      .populate('patient', 'name contactNumber')
      .sort({ appointmentDate: -1, timeSlot: 1 })
      .lean();
    const appointments = await withDoctors(records);

    res.status(200).json({ success: true, count: appointments.length, data: appointments });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update Appointment Status (Cancel/Complete)
 * @route   PUT /api/appointments/:id/status
 * @access  Private (Doctor, Admin, Receptionist)
 */
exports.updateAppointmentStatus = async (req, res, next) => {
  try {
    const status = text(req.body?.status);
    if (!['Scheduled', 'Completed', 'Cancelled'].includes(status)) throw httpError('Invalid status');

    const query = { _id: req.params.id, tenantId: req.user.tenantId };
    if (req.user.role === 'DOCTOR') query.doctor = req.user._id;
    const appointment = await req.tenantDB.model('Appointment').findOne(query);
    if (!appointment) throw httpError('Appointment not found', 404);

    appointment.status = status;
    await appointment.save();

    res.status(200).json({ success: true, message: `Appointment marked as ${status}`, data: appointment });
  } catch (error) {
    next(error);
  }
};
