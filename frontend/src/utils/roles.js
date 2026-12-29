const ADMINS = ['SUPER_ADMIN', 'HOSPITAL_ADMIN'];

const PERMISSIONS = {
  manageStaff: ADMINS,
  addPatient: [...ADMINS, 'RECEPTIONIST', 'DOCTOR'],
  viewAppointments: [...ADMINS, 'RECEPTIONIST', 'DOCTOR', 'NURSE'],
  manageAppointments: [...ADMINS, 'RECEPTIONIST', 'DOCTOR'],
  writePrescription: [...ADMINS, 'DOCTOR'],
};

export const can = (user, action) => Boolean(user && PERMISSIONS[action]?.includes(user.role));

export const roleLabel = (role = '') =>
  role
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

export const TIME_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
  '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM',
];

export const todayISO = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
