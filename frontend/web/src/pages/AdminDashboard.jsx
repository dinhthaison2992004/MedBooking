// pages/AdminDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { adminService } from '../services/adminApi';
import { Link } from 'react-router-dom';
import { UserPlus, Building2, Briefcase, Calendar, Users, UserCheck, Stethoscope, UserCog, FlaskConical, Package, TrendingUp, DollarSign } from 'lucide-react';
import { Building as BuildingIcon } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentUsers, setRecentUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [revenueData, setRevenueData] = useState(null);
  const [revenueLoading, setRevenueLoading] = useState(true);
  const [statType, setStatType] = useState('month');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);

  useEffect(() => {
    loadDashboardData();
    loadRevenueStatistics();
  }, []);

  useEffect(() => {
    loadRevenueStatistics();
  }, [statType, selectedYear, selectedMonth]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const data = await adminService.getDashboardStats();
      setStats(data.stats);
      setRecentUsers(data.recentUsers);
    } catch (err) {
      setError('Không thể tải dữ liệu tổng quan');
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadRevenueStatistics = async () => {
    try {
      setRevenueLoading(true);
      const params = {
        type: statType,
        year: selectedYear
      };
      if (statType === 'month') {
        params.month = selectedMonth;
      }
      const data = await adminService.getRevenueStatistics(statType, selectedYear, selectedMonth);
      setRevenueData(data);
    } catch (err) {
      console.error('Revenue statistics error:', err);
    } finally {
      setRevenueLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="mt-4 text-gray-600 text-lg">Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center bg-white rounded-2xl shadow-xl p-8 max-w-md">
          <div className="text-red-600 text-5xl mb-4">⚠️</div>
          <p className="text-red-600 text-lg mb-6">{error}</p>
          <button 
            onClick={loadDashboardData}
            className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all shadow-lg font-semibold"
          >
            Thử Lại
          </button>
        </div>
      </div>
    );
  }

  const statCards = [
    { label: 'Tổng Người Dùng', value: stats?.totalUsers || 0, icon: Users, gradient: 'from-blue-500 to-blue-600', bg: 'bg-blue-50' },
    { label: 'Đang Hoạt Động', value: stats?.activeUsers || 0, icon: UserCheck, gradient: 'from-green-500 to-green-600', bg: 'bg-green-50' },
    { label: 'Bác Sĩ', value: stats?.totalDoctors || 0, icon: Stethoscope, gradient: 'from-purple-500 to-purple-600', bg: 'bg-purple-50' },
    { label: 'Bệnh Nhân', value: stats?.totalPatients || 0, icon: Users, gradient: 'from-yellow-500 to-yellow-600', bg: 'bg-yellow-50' },
    { label: 'Nhân Viên', value: stats?.totalStaff || 0, icon: UserCog, gradient: 'from-red-500 to-red-600', bg: 'bg-red-50' },
    { label: 'Gói Xét Nghiệm', value: stats?.totalLabPackages || 0, icon: FlaskConical, gradient: 'from-teal-500 to-teal-600', bg: 'bg-teal-50' },
    { label: 'Gói Đang Hoạt Động', value: stats?.activeLabPackages || 0, icon: Package, gradient: 'from-indigo-500 to-indigo-600', bg: 'bg-indigo-50' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
          Tổng Quan Hệ Thống
        </h1>
        <p className="text-gray-600 text-lg">Quản lý và theo dõi toàn bộ hệ thống Medbooking</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-6 mb-8">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div 
              key={index}
              className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 border border-gray-100"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl bg-gradient-to-br ${stat.gradient} shadow-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-600 mb-1">{stat.label}</p>
              <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <Link 
          to="/admin/doctors" 
          className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 text-white group"
        >
          <div className="flex items-center">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm group-hover:bg-white/30 transition-all">
              <UserPlus className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-blue-100">Quản Lý</p>
              <p className="text-xl font-bold">Bác Sĩ</p>
            </div>
          </div>
        </Link>
        <Link 
          to="/admin/departments" 
          className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 text-white group"
        >
          <div className="flex items-center">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm group-hover:bg-white/30 transition-all">
              <Building2 className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-yellow-100">Quản Lý</p>
              <p className="text-xl font-bold">Khoa</p>
            </div>
          </div>
        </Link>
        <Link 
          to="/admin/specialties" 
          className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 text-white group"
        >
          <div className="flex items-center">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm group-hover:bg-white/30 transition-all">
              <Briefcase className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-purple-100">Quản Lý</p>
              <p className="text-xl font-bold">Chuyên Khoa</p>
            </div>
          </div>
        </Link>
        <Link 
          to="/admin/rooms" 
          className="bg-gradient-to-br from-gray-500 to-gray-600 rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 text-white group"
        >
          <div className="flex items-center">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm group-hover:bg-white/30 transition-all">
              <BuildingIcon className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-100">Quản Lý</p>
              <p className="text-xl font-bold">Phòng</p>
            </div>
          </div>
        </Link>
        <Link 
          to="/admin/bookings" 
          className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 text-white group"
        >
          <div className="flex items-center">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm group-hover:bg-white/30 transition-all">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-green-100">Quản Lý</p>
              <p className="text-xl font-bold">Phiếu Đặt Lịch</p>
            </div>
          </div>
        </Link>
        <Link 
          to="/admin/lab-packages" 
          className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 text-white group"
        >
          <div className="flex items-center">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm group-hover:bg-white/30 transition-all">
              <FlaskConical className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-teal-100">Quản Lý</p>
              <p className="text-xl font-bold">Gói Xét Nghiệm</p>
            </div>
          </div>
        </Link>
      </div>

      {/* Revenue Statistics */}
      <div className="bg-white rounded-2xl shadow-xl mb-8 border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center">
              <TrendingUp className="w-6 h-6 mr-2" />
              Thống Kê Doanh Thu
            </h2>
            <div className="flex items-center gap-4">
              <select
                value={statType}
                onChange={(e) => setStatType(e.target.value)}
                className="px-4 py-2 bg-white/20 backdrop-blur-sm border border-white/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-white/50 text-white"
              >
                <option value="month" className="text-gray-900">Theo Tháng</option>
                <option value="year" className="text-gray-900">Theo Năm</option>
              </select>
              <input
                type="number"
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                min="2020"
                max={new Date().getFullYear()}
                className="px-4 py-2 bg-white/20 backdrop-blur-sm border border-white/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-white/50 text-white w-24 placeholder-white/70"
                placeholder="Năm"
              />
              {statType === 'month' && (
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                  className="px-4 py-2 bg-white/20 backdrop-blur-sm border border-white/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-white/50 text-white"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => (
                    <option key={m} value={m} className="text-gray-900">Tháng {m}</option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>
        <div className="p-6">
          {revenueLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : revenueData && revenueData.data ? (
            <>
              <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-5 border-2 border-blue-200">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-gray-600">Tổng Doanh Thu</p>
                    <DollarSign className="w-5 h-5 text-blue-600" />
                  </div>
                  <p className="text-3xl font-bold text-blue-600">
                    {revenueData.totalRevenueFormatted || '0'} đ
                  </p>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-5 border-2 border-green-200">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-gray-600">Tổng Số Ca</p>
                    <Users className="w-5 h-5 text-green-600" />
                  </div>
                  <p className="text-3xl font-bold text-green-600">
                    {revenueData.totalCount || 0}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-5 border-2 border-purple-200">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-gray-600">Trung Bình/Ca</p>
                    <TrendingUp className="w-5 h-5 text-purple-600" />
                  </div>
                  <p className="text-3xl font-bold text-purple-600">
                    {revenueData.totalCount > 0 
                      ? new Intl.NumberFormat('vi-VN').format(Math.round(revenueData.totalRevenue / revenueData.totalCount))
                      : '0'} đ
                  </p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={revenueData.data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="period" 
                    tick={{ fontSize: 12, fill: '#6b7280' }}
                    angle={statType === 'year' ? 0 : -45}
                    textAnchor={statType === 'year' ? 'middle' : 'end'}
                    height={statType === 'year' ? 60 : 80}
                  />
                  <YAxis 
                    tick={{ fontSize: 12, fill: '#6b7280' }}
                    tickFormatter={(value) => {
                      if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
                      if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
                      return value;
                    }}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                    formatter={(value, name) => {
                      if (name === 'revenue') {
                        return [new Intl.NumberFormat('vi-VN').format(value) + ' đ', 'Doanh thu'];
                      }
                      return [value, 'Số ca'];
                    }}
                    labelFormatter={(label) => {
                      if (statType === 'year') {
                        const [year, month] = label.split('-');
                        return `Tháng ${parseInt(month)}/${year}`;
                      } else {
                        const [year, month, day] = label.split('-');
                        return `Ngày ${day}/${month}/${year}`;
                      }
                    }}
                  />
                  <Legend />
                  <Bar dataKey="revenue" fill="#3B82F6" name="Doanh thu (đ)" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="count" fill="#10B981" name="Số ca" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <p className="text-lg">Không có dữ liệu thống kê</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Users */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4">
          <h2 className="text-xl font-bold text-white flex items-center">
            <Users className="w-6 h-6 mr-2" />
            Người Dùng Mới
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Người Dùng
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Vai Trò
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Trạng Thái
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Tham Gia
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {recentUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-semibold text-gray-900">
                        {user.name || 'Chưa có tên'}
                      </div>
                      <div className="text-sm text-gray-500">{user.email}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${
                      user.role === 'ADMIN' ? 'bg-gradient-to-r from-red-500 to-red-600 text-white' :
                      user.role === 'DOCTOR' ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white' :
                      user.role === 'STAFF' ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white' :
                      'bg-gradient-to-r from-green-500 to-green-600 text-white'
                    }`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${
                      user.is_active ? 'bg-green-100 text-green-800 border-2 border-green-300' : 'bg-red-100 text-red-800 border-2 border-red-300'
                    }`}>
                      {user.is_active ? 'Hoạt Động' : 'Không Hoạt Động'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(user.created_at).toLocaleDateString('vi-VN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
