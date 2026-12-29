import { NavLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../redux/slices/authSlice';
import { can } from '../utils/roles';
import { LayoutDashboard, Users, Calendar, FileText, UserCog, LogOut, Activity, X } from 'lucide-react';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const close = () => setIsOpen(false);
  const handleLogout = () => {
    dispatch(logout());
    close();
  };

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { name: 'Patients', icon: Users, path: '/dashboard/patients' },
    can(user, 'viewAppointments') && { name: 'Appointments', icon: Calendar, path: '/dashboard/appointments' },
    { name: 'Prescriptions', icon: FileText, path: '/dashboard/prescriptions' },
    can(user, 'manageStaff') && { name: 'Staff', icon: UserCog, path: '/dashboard/staff' },
  ].filter(Boolean);

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-64 lg:w-56 xl:w-64 bg-white border-r border-gray-200 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="h-16 flex items-center justify-between px-5 xl:px-6 border-b border-gray-100 shrink-0">
        <div className="flex items-center">
          <Activity className="h-6 w-6 text-teal-600 mr-2" />
          <span className="text-lg xl:text-xl font-bold text-gray-800">Prime Health</span>
        </div>
        <button
          onClick={close}
          aria-label="Close menu"
          className="lg:hidden p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        <ul className="space-y-1 px-3">
          {menuItems.map(({ name, icon: Icon, path }) => (
            <li key={name}>
              <NavLink
                to={path}
                end={path === '/dashboard'}
                onClick={close}
                className={({ isActive }) =>
                  `flex items-center px-3 py-2.5 rounded-lg transition-colors duration-200 ${
                    isActive ? 'bg-teal-50 text-teal-700 font-medium' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`
                }
              >
                <Icon className="h-5 w-5 mr-3" />
                {name}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="p-4 border-t border-gray-100">
        <button
          onClick={handleLogout}
          className="flex w-full items-center px-3 py-2.5 text-red-600 rounded-lg hover:bg-red-50 transition-colors duration-200"
        >
          <LogOut className="h-5 w-5 mr-3" />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
