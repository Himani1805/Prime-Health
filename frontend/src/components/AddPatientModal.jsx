import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import api, { errorMessage } from '../api/axiosConfig';
import { todayISO } from '../utils/roles';
import { toast } from 'react-toastify';
import { X, Loader2, User, Phone } from 'lucide-react';

const AddPatientModal = ({ onClose, onSuccess }) => {
  const { user } = useSelector((state) => state.auth);
  const isDoctor = user?.role === 'DOCTOR';
  const [doctors, setDoctors] = useState([]);

  useEffect(() => {
    if (isDoctor) return;
    api.get('/users', { params: { role: 'DOCTOR' } })
      .then((res) => setDoctors(res.data.data))
      .catch(() => setDoctors([]));
  }, [isDoctor]);


  const [formData, setFormData] = useState({
    name: '',
    dateOfBirth: '',
    gender: 'Male',
    contactNumber: '',
    patientType: 'OPD',
    address: '',
    bloodGroup: '',
    assignedDoctor: '',
  });
  const [profilePicture, setProfilePicture] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setProfilePicture(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = new FormData();
      Object.keys(formData).forEach(key => {
        data.append(key, formData[key]);
      });
      if (profilePicture) {
        data.append('profilePicture', profilePicture);
      }

      await api.post('/patients/register', data);
      toast.success('Patient registered successfully!');
      onSuccess();
      onClose();
    } catch (error) {
      const message = errorMessage(error, 'Registration failed');
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 transition-opacity">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg md:max-w-xl overflow-hidden transform transition-all scale-100 max-h-[90vh] flex flex-col">

        <div className="bg-teal-600 p-4 md:p-6 flex justify-between items-center text-white shrink-0">
          <h2 className="text-lg md:text-xl font-bold flex items-center gap-2">
            <User className="h-5 w-5" /> Register New Patient
          </h2>
          <button
            onClick={onClose}
            className="text-teal-100 hover:text-white hover:bg-teal-700 rounded-full p-1 transition"
          >
            <X className="h-5 w-5 md:h-6 md:w-6" />
          </button>
        </div>

        <div className="p-4 md:p-6 space-y-4 overflow-y-auto flex-1">
          <form onSubmit={handleSubmit} className="space-y-4">

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input
                type="text"
                name="name"
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                placeholder="e.g. John Doe"
                value={formData.name}
                onChange={handleChange}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Number *</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    name="contactNumber"
                    required
                    className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                    placeholder="9876543210"
                    value={formData.contactNumber}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                <input
                  type="date"
                  name="dateOfBirth"
                  max={todayISO()}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                <select
                  name="gender"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white"
                  value={formData.gender}
                  onChange={handleChange}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select
                  name="patientType"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white"
                  value={formData.patientType}
                  onChange={handleChange}
                >
                  <option value="OPD">OPD (Outpatient)</option>
                  <option value="IPD">IPD (Inpatient)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Blood Group</label>
                <select
                  name="bloodGroup"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white"
                  value={formData.bloodGroup}
                  onChange={handleChange}
                >
                  <option value="">Unknown</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              {!isDoctor && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Assigned Doctor</label>
                  <select
                    name="assignedDoctor"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white"
                    value={formData.assignedDoctor}
                    onChange={handleChange}
                  >
                    <option value="">Not assigned</option>
                    {doctors.map((d) => (
                      <option key={d._id} value={d._id}>
                        Dr. {d.firstName} {d.lastName}{d.department ? ` (${d.department})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Profile Picture</label>
              <input
                type="file"
                name="profilePicture"
                accept="image/png,image/jpeg"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                onChange={handleFileChange}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <textarea
                name="address"
                rows="2"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                placeholder="Street address, City..."
                value={formData.address}
                onChange={handleChange}
              ></textarea>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={onClose}
                className="px-3 md:px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition text-sm md:text-base"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className={`px-4 md:px-6 py-2 text-white bg-teal-600 hover:bg-teal-700 rounded-lg flex items-center transition text-sm md:text-base ${loading ? 'opacity-70 cursor-not-allowed' : ''
                  }`}
              >
                {loading ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : null}
                {loading ? 'Saving...' : 'Register Patient'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddPatientModal;