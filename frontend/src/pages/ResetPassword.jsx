import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axiosInstance, { errorMessage } from '../api/axiosConfig';
import { toast } from 'react-toastify';
import { Lock, Loader2, ArrowLeft, Activity } from 'lucide-react';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await axiosInstance.put(`/auth/resetpassword/${token}`, { password });
      toast.success('Password updated. Please sign in.');
      navigate('/login');
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to reset password'));
    } finally {
      setLoading(false);
    }
  };

  const field = (label, value, onChange) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Lock className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          className="pl-10 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-blue-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100">
        <div className="bg-teal-600 p-8 text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-white p-3 rounded-full">
              <Activity className="h-8 w-8 text-teal-600" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-white">Choose a New Password</h2>
        </div>
        <div className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {field('New Password', password, setPassword)}
            {field('Confirm Password', confirm, setConfirm)}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center py-3 px-4 rounded-lg shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-70"
            >
              {loading && <Loader2 className="animate-spin mr-2 h-5 w-5" />}
              Update Password
            </button>
          </form>
          <div className="mt-6 text-center border-t border-gray-100 pt-4">
            <Link to="/login" className="flex items-center justify-center text-sm font-medium text-gray-600 hover:text-teal-600">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
