const User = require('../models/user.model.js');
const { patientScope, withDoctors } = require('../utils/helpers.js');

const appointmentScope = (user) => ({
  tenantId: user.tenantId,
  ...(user.role === 'DOCTOR' ? { doctor: user._id } : {}),
});

exports.getDashboardStats = async (req, res, next) => {
  try {
    const Patient = req.tenantDB.model('Patient');
    const Appointment = req.tenantDB.model('Appointment');
    const patientFilter = patientScope(req.user);
    const appointmentFilter = appointmentScope(req.user);

    const [totalPatients, totalDoctors, totalAppointments, pendingAppointments, recentPatients, appointments] =
      await Promise.all([
        Patient.countDocuments(patientFilter),
        User.countDocuments({ tenantId: req.user.tenantId, role: 'DOCTOR', status: 'ACTIVE' }),
        Appointment.countDocuments(appointmentFilter),
        Appointment.countDocuments({ ...appointmentFilter, status: 'Scheduled' }),
        Patient.find(patientFilter).sort({ createdAt: -1 }).limit(5).lean(),
        Appointment.find(appointmentFilter).sort({ createdAt: -1 }).limit(5).populate('patient', 'name').lean(),
      ]);

    res.status(200).json({
      success: true,
      data: {
        stats: { totalPatients, totalDoctors, totalAppointments, pendingAppointments },
        recentPatients,
        recentAppointments: await withDoctors(appointments),
      },
    });
  } catch (error) {
    next(error);
  }
};

const countByMonth = (Model, filter, field, from, to) =>
  Model.aggregate([
    { $match: { ...filter, [field]: { $gte: from, $lt: to } } },
    { $group: { _id: { year: { $year: `$${field}` }, month: { $month: `$${field}` } }, count: { $sum: 1 } } },
  ]);

exports.getChartData = async (req, res, next) => {
  try {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth();
    const from = new Date(Date.UTC(year, month - 5, 1));
    const to = new Date(Date.UTC(year, month + 1, 1));

    const [patientStats, appointmentStats] = await Promise.all([
      countByMonth(req.tenantDB.model('Patient'), patientScope(req.user), 'createdAt', from, to),
      countByMonth(req.tenantDB.model('Appointment'), appointmentScope(req.user), 'appointmentDate', from, to),
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const chartData = Array.from({ length: 6 }, (_, i) => {
      const date = new Date(Date.UTC(year, month - 5 + i, 1));
      const count = (stats) =>
        stats.find((s) => s._id.year === date.getUTCFullYear() && s._id.month === date.getUTCMonth() + 1)?.count || 0;
      return {
        name: monthNames[date.getUTCMonth()],
        patients: count(patientStats),
        appointments: count(appointmentStats),
      };
    });

    const current = chartData[5].patients;
    const previous = chartData[4].patients;
    const growthRate = previous ? Number((((current - previous) / previous) * 100).toFixed(1)) : current ? 100 : 0;

    res.status(200).json({ success: true, data: { chartData, growthRate } });
  } catch (error) {
    next(error);
  }
};
