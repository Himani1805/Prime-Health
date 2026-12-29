const mongoose = require('mongoose');
const Patient = require('../models/patient.model.js');
const Appointment = require('../models/appointment.model.js');
const Prescription = require('../models/prescription.model.js');
const PrescriptionTemplate = require('../models/prescriptionTemplate.model.js');

const TENANT_MODELS = [Patient, Appointment, Prescription, PrescriptionTemplate];

/**
 * Returns a connection to the dedicated database of one hospital.
 * It shares the global connection pool and has every tenant model registered.
 */
const getTenantDB = async (tenantId) => {
  const dbName = `t_${tenantId.replace(/-/g, '')}`;
  const conn = mongoose.connection.useDb(dbName, { useCache: true });

  for (const model of TENANT_MODELS) {
    if (!conn.models[model.modelName]) conn.model(model.modelName, model.schema);
  }
  return conn;
};

module.exports = { getTenantDB };
