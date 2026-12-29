import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axiosInstance, { errorMessage } from '../api/axiosConfig';
import { can } from '../utils/roles';
import { toast } from 'react-toastify';
import AddPatientModal from '../components/AddPatientModal';
import {
  Search,
  Plus,
  User,
  Loader2,
  Calendar,
  Phone
} from 'lucide-react';

const Patients = () => {
  const [patients, setPatients] = useState([]);
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const calculateAge = (dob) => {
    if (!dob) return 'N/A';
    const birthDate = new Date(dob);
    const difference = Date.now() - birthDate.getTime();
    const ageDate = new Date(difference);
    return Math.abs(ageDate.getUTCFullYear() - 1970);
  };

  const fetchPatients = async (search = '') => {
    setLoading(true);
    try {
      const response = await axiosInstance.get('/patients', { params: { search } });
      setPatients(response.data.data);
    } catch (error) {
      const msg = errorMessage(error, 'Failed to fetch patients');
      toast.error(msg);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchPatients(searchTerm);
    }, searchTerm ? 350 : 0);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Patient Management</h2>
          <p className="text-gray-500 text-sm">View and manage registered patients</p>
        </div>

        {can(user, 'addPatient') && (
          <button
            className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-sm"
            onClick={() => setIsModalOpen(true)}
          >
            <Plus className="h-4 w-4" />
            Add New Patient
          </button>
        )}
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <div className="relative max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="pl-10 w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-colors"
            placeholder="Search by Name, ID, or Phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Data Table with Horizontal Scroll */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="responsive-table min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 xl:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Patient Info</th>
                <th className="px-3 xl:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Contact</th>
                <th className="px-3 xl:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Age / Gender</th>
                <th className="px-3 xl:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Type</th>
                <th className="px-3 xl:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Department</th>
                <th className="lg:hidden xl:table-cell px-3 xl:px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Date Added</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center">
                    <div className="flex justify-center items-center text-teal-600">
                      <Loader2 className="animate-spin h-8 w-8" />
                      <span className="ml-2 font-medium">Loading Records...</span>
                    </div>
                  </td>
                </tr>
              ) : patients.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center text-gray-500">
                    No patients found.
                  </td>
                </tr>
              ) : (
                patients.map((patient) => (
                  <tr key={patient._id} className="hover:bg-gray-50 transition-colors">
                    <td className="cell-full px-3 xl:px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="shrink-0 h-10 w-10 bg-teal-100 rounded-full overflow-hidden flex items-center justify-center text-teal-700">
                          {patient.profilePicture ? (
                            <img src={patient.profilePicture} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <User className="h-5 w-5" />
                          )}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{patient.name}</div>
                          <div className="text-xs text-gray-500 font-mono">ID: {patient.patientId}</div>
                        </div>
                      </div>
                    </td>
                    <td data-label="Contact" className="px-3 xl:px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-700">
                        <Phone className="h-4 w-4 mr-2 text-gray-400" />
                        {patient.contactNumber}
                      </div>
                    </td>
                    <td data-label="Age / Gender" className="px-3 xl:px-4 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{patient.dateOfBirth ? `${calculateAge(patient.dateOfBirth)} Yrs` : 'N/A'}</div>
                      <div className="text-xs text-gray-500 capitalize">{patient.gender}</div>
                    </td>
                    <td data-label="Type" className="px-3 xl:px-4 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${patient.patientType === 'IPD'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-green-100 text-green-800'
                        }`}>
                        {patient.patientType}
                      </span>
                    </td>
                    <td data-label="Department" className="px-3 xl:px-4 py-4 whitespace-nowrap text-sm text-gray-700">
                      {patient.department || '-'}
                    </td>
                    <td data-label="Date Added" className="lg:hidden xl:table-cell px-3 xl:px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center">
                        <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                        {new Date(patient.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <AddPatientModal
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            fetchPatients(searchTerm);
            setIsModalOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default Patients;