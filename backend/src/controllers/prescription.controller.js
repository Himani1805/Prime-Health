const PDFDocument = require('pdfkit');
const User = require('../models/user.model.js');
const Hospital = require('../models/hospital.model.js');
const {
  httpError,
  text,
  generateId,
  findPatient,
  findDoctor,
  withDoctors,
  cleanMedicines,
} = require('../utils/helpers.js');

const scopeFor = (user) => ({
  tenantId: user.tenantId,
  ...(user.role === 'DOCTOR' ? { doctor: user._id } : {}),
});

/**
 * @desc    Create a new Prescription
 * @route   POST /api/prescriptions
 * @access  Private (Doctor, Hospital Admin)
 */
exports.createPrescription = async (req, res, next) => {
  try {
    const { patientId, doctorId, medicines, notes } = req.body || {};
    if (!patientId) throw httpError('Patient ID is required');
    const cleaned = cleanMedicines(medicines);

    const patient = await findPatient(req, patientId);
    if (!patient) throw httpError('Patient not found in this hospital records', 404);

    let doctor = req.user;
    if (req.user.role !== 'DOCTOR') {
      const chosen = doctorId || patient.assignedDoctor;
      if (chosen) {
        doctor = await findDoctor(req, chosen);
        if (!doctor) throw httpError('Selected doctor was not found', 404);
      }
    }

    const prescription = await req.tenantDB.model('Prescription').create({
      tenantId: req.user.tenantId,
      doctor: doctor._id,
      patient: patient._id,
      prescriptionId: generateId('RX'),
      medicines: cleaned,
      notes: text(notes),
    });

    res.status(201).json({ success: true, message: 'Prescription created successfully', data: prescription });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get All Prescriptions
 * @route   GET /api/prescriptions
 * @access  Private
 */
exports.getPrescriptions = async (req, res, next) => {
  try {
    const records = await req.tenantDB
      .model('Prescription')
      .find(scopeFor(req.user))
      .populate('patient', 'name patientId')
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ success: true, data: await withDoctors(records) });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Download Prescription PDF
 * @route   GET /api/prescriptions/:id/download
 * @access  Private
 */
exports.downloadPrescription = async (req, res, next) => {
  try {
    const prescription = await req.tenantDB
      .model('Prescription')
      .findOne({ ...scopeFor(req.user), _id: req.params.id })
      .populate('patient')
      .lean();
    if (!prescription) throw httpError('Prescription not found', 404);

    const [doctor, hospital] = await Promise.all([
      User.findById(prescription.doctor).lean(),
      Hospital.findOne({ tenantId: req.user.tenantId }).lean(),
    ]);
    const patient = prescription.patient || {};

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${prescription.prescriptionId}.pdf"`);
    doc.pipe(res);

    doc.fillColor('#0f766e').fontSize(22).font('Helvetica-Bold').text(hospital?.name || 'Prime Health', { align: 'center' });
    doc.fillColor('#4b5563').fontSize(10).font('Helvetica');
    if (hospital) doc.text(`${hospital.address}  |  ${hospital.contactNumber}`, { align: 'center' });
    doc.moveDown(0.8);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#0f766e').stroke();
    doc.moveDown(1);

    doc.fillColor('black').fontSize(11).font('Helvetica-Bold');
    doc.text(`Dr. ${doctor ? `${doctor.firstName} ${doctor.lastName}` : 'Unknown'}`);
    doc.font('Helvetica').fontSize(10);
    if (doctor?.department) doc.text(doctor.department);
    doc.text(`Prescription ID: ${prescription.prescriptionId}`);
    doc.text(`Date: ${new Date(prescription.createdAt).toDateString()}`);
    doc.moveDown();

    doc.fontSize(12).font('Helvetica-Bold').text('Patient Details');
    doc.font('Helvetica').fontSize(10);
    doc.text(`Name: ${patient.name || 'Unknown'}`);
    if (patient.patientId) doc.text(`Patient ID: ${patient.patientId}`);
    if (patient.gender) doc.text(`Gender: ${patient.gender}`);
    if (patient.contactNumber) doc.text(`Contact: ${patient.contactNumber}`);
    doc.moveDown(1.2);

    doc.fontSize(12).font('Helvetica-Bold').text('Medicines');
    doc.moveDown(0.5);
    const columns = [
      ['Medicine', 'name', 50, 160],
      ['Dosage', 'dosage', 215, 100],
      ['Frequency', 'frequency', 320, 100],
      ['Duration', 'duration', 425, 120],
    ];
    let y = doc.y;
    doc.fontSize(10);
    columns.forEach(([label, , x, width]) => doc.text(label, x, y, { width }));
    y += 16;
    doc.moveTo(50, y).lineTo(545, y).strokeColor('#d1d5db').stroke();
    y += 8;

    doc.font('Helvetica');
    for (const med of prescription.medicines) {
      if (y > 720) {
        doc.addPage();
        y = 50;
      }
      let height = 0;
      for (const [, key, x, width] of columns) {
        const value = med[key] || '';
        height = Math.max(height, doc.heightOfString(value, { width }));
        doc.text(value, x, y, { width });
      }
      y += height + 3;
      if (med.instructions) {
        doc.fontSize(9).fillColor('#6b7280');
        doc.text(`Note: ${med.instructions}`, 50, y, { width: 495 });
        y += doc.heightOfString(`Note: ${med.instructions}`, { width: 495 }) + 2;
        doc.fontSize(10).fillColor('black');
      }
      y += 8;
    }

    doc.x = 50;
    doc.y = y + 10;
    if (prescription.notes) {
      doc.fontSize(12).font('Helvetica-Bold').text('Advice / Notes', { width: 495 });
      doc.fontSize(10).font('Helvetica').text(prescription.notes, { width: 495 });
    }

    doc.moveDown(2);
    doc.fontSize(10).fillColor('#0f766e').text('Get Well Soon!', 50, doc.y, { width: 495, align: 'center' });
    doc.end();
  } catch (error) {
    next(error);
  }
};
