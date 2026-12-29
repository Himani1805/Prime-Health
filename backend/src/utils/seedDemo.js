const Hospital = require('../models/hospital.model.js');
const User = require('../models/user.model.js');
const { getTenantDB } = require('../config/tenantDb.js');

const DEMO_LICENSE = 'PH-DEMO-001';

const STAFF = [
  ['Ananya', 'Sharma', 'admin@example.com', 'Admin@123', 'HOSPITAL_ADMIN', 'Administration', 'Female'],
  ['Rohan', 'Mehta', 'doctor@example.com', 'Doctor@123', 'DOCTOR', 'Cardiology', 'Male'],
  ['Priya', 'Verma', 'reception@example.com', 'Reception@123', 'RECEPTIONIST', 'Front Desk', 'Female'],
  ['Kavya', 'Iyer', 'kavya.iyer@example.com', 'Doctor@123', 'DOCTOR', 'General Medicine', 'Female'],
  ['Arjun', 'Nair', 'arjun.nair@example.com', 'Doctor@123', 'DOCTOR', 'Orthopedics', 'Male'],
  ['Sneha', 'Kapoor', 'sneha.kapoor@example.com', 'Nurse@123', 'NURSE', 'Cardiology', 'Female'],
  ['Vikram', 'Joshi', 'vikram.joshi@example.com', 'Pharma@123', 'PHARMACIST', 'Pharmacy', 'Male'],
];

const PATIENT_NAMES = [
  'Amit Kumar', 'Neha Gupta', 'Rahul Singh', 'Pooja Agarwal', 'Sanjay Malhotra', 'Ritu Bansal',
  'Karan Chopra', 'Meera Pillai', 'Aditya Rao', 'Simran Kaur', 'Nikhil Saxena', 'Divya Menon',
  'Manish Tiwari', 'Swati Mishra', 'Varun Bhatia', 'Isha Reddy', 'Gaurav Pandey', 'Nisha Arora',
  'Harsh Vardhan', 'Tanvi Desai', 'Mohit Sinha', 'Anjali Thakur', 'Deepak Yadav', 'Shreya Ghosh',
];

const REASONS = {
  Cardiology: ['Chest discomfort', 'Blood pressure review', 'ECG follow-up', 'Palpitations'],
  'General Medicine': ['Fever and cough', 'Routine checkup', 'Diabetes review', 'Persistent headache'],
  Orthopedics: ['Knee pain', 'Lower back pain', 'Fracture follow-up', 'Shoulder stiffness'],
};

const TEMPLATES = [
  {
    name: 'Common Cold',
    medicines: [
      { name: 'Paracetamol', dosage: '500mg', frequency: '1-0-1', duration: '3 Days', instructions: 'After food' },
      { name: 'Cetirizine', dosage: '10mg', frequency: '0-0-1', duration: '5 Days', instructions: 'At bedtime' },
    ],
  },
  {
    name: 'Hypertension',
    medicines: [
      { name: 'Amlodipine', dosage: '5mg', frequency: '1-0-0', duration: '30 Days', instructions: 'Every morning' },
      { name: 'Telmisartan', dosage: '40mg', frequency: '1-0-0', duration: '30 Days', instructions: 'After breakfast' },
    ],
  },
  {
    name: 'Joint Pain',
    medicines: [
      { name: 'Aceclofenac', dosage: '100mg', frequency: '1-0-1', duration: '5 Days', instructions: 'After food' },
      { name: 'Pantoprazole', dosage: '40mg', frequency: '1-0-0', duration: '5 Days', instructions: 'Before breakfast' },
    ],
  },
];

const TIME_SLOTS = ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM'];

const dayOffset = (days) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days));
};

const monthDay = (monthsAgo, day) => {
  const now = new Date();
  const maxDay = monthsAgo === 0 ? now.getUTCDate() : 28;
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, Math.min(day, maxDay)));
};

/** Creates one sample hospital with staff and records if it does not exist yet. */
const seedDemo = async () => {
  if (process.env.SEED_DEMO === 'false') return;
  if (await Hospital.exists({ licenseNumber: DEMO_LICENSE })) return;
  if (await User.exists({ email: { $in: STAFF.map((s) => s[2]) } })) return;

  const hospital = await Hospital.create({
    name: 'Prime Care Hospital',
    address: '24 MG Road, Bengaluru',
    contactNumber: '+91 98765 43210',
    adminEmail: STAFF[0][2],
    licenseNumber: DEMO_LICENSE,
    status: 'ACTIVE',
  });
  const { tenantId } = hospital;

  try {
    const staff = await User.create(
      STAFF.map(([firstName, lastName, email, password, role, department, gender], i) => ({
        firstName,
        lastName,
        email,
        password,
        role,
        department,
        gender,
        tenantId,
        phone: `98100${String(10000 + i * 137)}`,
      }))
    );
    const doctors = staff.filter((s) => s.role === 'DOCTOR');
    const db = await getTenantDB(tenantId);

    const perMonth = [2, 3, 3, 4, 5, 7];
    let n = 0;
    const patientDocs = [];
    perMonth.forEach((count, m) => {
      for (let i = 0; i < count; i += 1, n += 1) {
        const doctor = doctors[n % doctors.length];
        const createdAt = monthDay(5 - m, 2 + i * 4);
        patientDocs.push({
          name: PATIENT_NAMES[n],
          dateOfBirth: new Date(Date.UTC(1955 + ((n * 7) % 50), n % 12, 1 + (n % 27))),
          gender: n % 2 === 0 ? 'Male' : 'Female',
          bloodGroup: ['A+', 'B+', 'O+', 'AB+', 'O-'][n % 5],
          contactNumber: `98700${String(20000 + n * 311)}`,
          address: 'Bengaluru, Karnataka',
          patientType: n % 5 === 0 ? 'IPD' : 'OPD',
          assignedDoctor: doctor._id,
          department: doctor.department,
          tenantId,
          patientId: `P-${String(1001 + n)}`,
          createdAt,
          updatedAt: createdAt,
        });
      }
    });
    const patients = await db.model('Patient').insertMany(patientDocs);

    const appointmentDocs = [];
    const addAppointment = (patient, date, slot, status, i) => {
      const reasons = REASONS[patient.department];
      const createdAt = date > new Date() ? dayOffset(-(i % 3)) : new Date(date.getTime() - 86400000);
      appointmentDocs.push({
        tenantId,
        doctor: patient.assignedDoctor,
        patient: patient._id,
        appointmentDate: date,
        timeSlot: slot,
        status,
        reason: reasons[i % reasons.length],
        createdAt,
        updatedAt: createdAt,
      });
    };

    patients.forEach((p, i) => {
      addAppointment(p, p.createdAt, TIME_SLOTS[i % TIME_SLOTS.length], i % 9 === 4 ? 'Cancelled' : 'Completed', i);
      if (i % 2 === 0 && i < 17) {
        const followUp = new Date(p.createdAt.getTime() + 10 * 86400000);
        addAppointment(p, followUp, TIME_SLOTS[(i + 3) % TIME_SLOTS.length], 'Completed', i + 1);
      }
    });
    patients.slice(-9).forEach((p, i) => {
      addAppointment(p, dayOffset(1 + (i % 5)), TIME_SLOTS[(i + 1) % TIME_SLOTS.length], 'Scheduled', i);
    });
    await db.model('Appointment').insertMany(appointmentDocs);

    const templateFor = { Cardiology: 1, 'General Medicine': 0, Orthopedics: 2 };
    await db.model('Prescription').insertMany(
      patients.slice(-10).map((p, i) => ({
        tenantId,
        doctor: p.assignedDoctor,
        patient: p._id,
        prescriptionId: `RX-${String(5001 + i)}`,
        medicines: TEMPLATES[templateFor[p.department]].medicines,
        notes: ['Stay hydrated and rest well.', 'Follow up after two weeks.', 'Reduce salt intake and walk daily.'][i % 3],
        createdAt: p.createdAt,
        updatedAt: p.createdAt,
      }))
    );

    await db.model('PrescriptionTemplate').insertMany(
      TEMPLATES.map((t) => ({ ...t, tenantId, createdBy: doctors[0]._id }))
    );

    console.log('Demo hospital seeded');
  } catch (error) {
    await User.deleteMany({ tenantId });
    await (await getTenantDB(tenantId)).dropDatabase().catch(() => {});
    await Hospital.deleteOne({ _id: hospital._id });
    throw error;
  }
};

module.exports = seedDemo;
