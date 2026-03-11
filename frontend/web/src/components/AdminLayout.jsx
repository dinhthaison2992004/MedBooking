// Admin Layout with Sidebar
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import {
  Home,
  Users,
  UserPlus,
  Calendar,
  Clock,
  Building,
  Briefcase,
  LogOut,
  Menu,
  X,
  BarChart3,
  Heart,
  MessageCircle
} from 'lucide-react';

const AdminLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const menuItems = [
    { path: '/admin/dashboard', icon: Home, label: 'Tổng Quan' },
    { path: '/admin/statistics', icon: BarChart3, label: 'Thống Kê' },
    { path: '/admin/users', icon: Users, label: 'Người Dùng' },
    { path: '/admin/doctors', icon: UserPlus, label: 'Bác Sĩ' },
    { path: '/admin/departments', icon: Building, label: 'Khoa' },
    { path: '/admin/specialties', icon: Briefcase, label: 'Chuyên Khoa' },
    { path: '/admin/rooms', icon: Building, label: 'Phòng' },
    { path: '/admin/lab-packages', icon: Building, label: 'Gói xét nghiệm' },
    { path: '/admin/health-packages', icon: Heart, label: 'Gói khám sức khỏe' },
    { path: '/admin/medications', icon: Briefcase, label: 'Thuốc' },
    { path: '/admin/faqs', icon: MessageCircle, label: 'Câu hỏi thường gặp' },
    { path: '/admin/staff', icon: Users, label: 'Nhân viên' }
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <aside
        className={`${sidebarOpen ? 'w-64' : 'w-20'
          } bg-white shadow-lg transition-all duration-300 flex flex-col`}
      >
        {/* Logo & Toggle */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-200">
          {sidebarOpen ? (
            <>
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold">M</span>
                </div>
                <span className="font-bold text-gray-900">Medbooking</span>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </>
          ) : (
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-1 hover:bg-gray-100 rounded mx-auto"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center px-4 py-3 text-sm font-medium transition-colors ${active
                  ? 'bg-blue-50 text-blue-600 border-r-4 border-blue-600'
                  : 'text-gray-700 hover:bg-gray-50'
                  }`}
              >
                <Icon className={`w-5 h-5 ${!sidebarOpen && 'mx-auto'}`} />
                {sidebarOpen && <span className="ml-3">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="border-t border-gray-200 p-4">
          {sidebarOpen ? (
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Đăng Xuất
            </button>
          ) : (
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
              title="Đăng Xuất"
            >
              <LogOut className="w-5 h-5" />
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
};

export default AdminLayout;

