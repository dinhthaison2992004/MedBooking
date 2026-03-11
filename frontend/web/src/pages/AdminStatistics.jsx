// pages/AdminStatistics.jsx
import React, { useState, useEffect } from 'react';
import { adminService } from '../services/adminApi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { TrendingUp, DollarSign, Calendar, Users } from 'lucide-react';

const AdminStatistics = () => {
  const [revenueData, setRevenueData] = useState(null);
  const [revenueLoading, setRevenueLoading] = useState(true);
  const [statType, setStatType] = useState('month'); // 'month' or 'year'
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);

  useEffect(() => {
    loadRevenueStatistics();
  }, [statType, selectedYear, selectedMonth]);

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
          Thống Kê Doanh Thu
        </h1>
        <p className="text-gray-600 text-lg">Xem thống kê doanh thu theo tháng và năm</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-xl p-6 mb-6 border border-gray-100">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Loại thống kê:</label>
            <select
              value={statType}
              onChange={(e) => setStatType(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="month">Theo Tháng</option>
              <option value="year">Theo Năm</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Năm:</label>
            <input
              type="number"
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              min="2020"
              max={new Date().getFullYear()}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-24"
            />
          </div>
          {statType === 'month' && (
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700">Tháng:</label>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => (
                  <option key={m} value={m}>Tháng {m}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      {revenueData && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl shadow-lg p-6 border-2 border-blue-200 hover:shadow-xl transition-all transform hover:-translate-y-1">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
            </div>
            <p className="text-sm font-semibold text-gray-600 mb-2">Tổng Doanh Thu</p>
            <p className="text-3xl font-bold text-blue-600">
              {revenueData.totalRevenueFormatted || '0'} đ
            </p>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl shadow-lg p-6 border-2 border-green-200 hover:shadow-xl transition-all transform hover:-translate-y-1">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg">
                <Users className="w-6 h-6 text-white" />
              </div>
            </div>
            <p className="text-sm font-semibold text-gray-600 mb-2">Tổng Số Ca</p>
            <p className="text-3xl font-bold text-green-600">
              {revenueData.totalCount || 0}
            </p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl shadow-lg p-6 border-2 border-purple-200 hover:shadow-xl transition-all transform hover:-translate-y-1">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
            </div>
            <p className="text-sm font-semibold text-gray-600 mb-2">Trung Bình/Ca</p>
            <p className="text-3xl font-bold text-purple-600">
              {revenueData.totalCount > 0 
                ? new Intl.NumberFormat('vi-VN').format(Math.round(revenueData.totalRevenue / revenueData.totalCount))
                : '0'} đ
            </p>
          </div>

          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl shadow-lg p-6 border-2 border-gray-200 hover:shadow-xl transition-all transform hover:-translate-y-1">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-gradient-to-br from-gray-500 to-gray-600 rounded-xl shadow-lg">
                <Calendar className="w-6 h-6 text-white" />
              </div>
            </div>
            <p className="text-sm font-semibold text-gray-600 mb-2">Kỳ Thống Kê</p>
            <p className="text-xl font-bold text-gray-900">
              {statType === 'year' 
                ? `Năm ${selectedYear}`
                : `Tháng ${selectedMonth}/${selectedYear}`}
            </p>
          </div>
        </div>
      )}

      {/* Chart */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4">
          <h2 className="text-xl font-bold text-white flex items-center">
            <TrendingUp className="w-6 h-6 mr-2" />
            Biểu Đồ Doanh Thu
          </h2>
        </div>
        <div className="p-6">
          {revenueLoading ? (
            <div className="flex items-center justify-center h-96">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : revenueData && revenueData.data ? (
            <>
              <ResponsiveContainer width="100%" height={500}>
                <BarChart data={revenueData.data} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="period" 
                    tick={{ fontSize: 12 }}
                    angle={statType === 'year' ? 0 : -45}
                    textAnchor={statType === 'year' ? 'middle' : 'end'}
                    height={statType === 'year' ? 60 : 100}
                  />
                  <YAxis 
                    yAxisId="left"
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => {
                      if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
                      if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
                      return value;
                    }}
                    label={{ value: 'Doanh thu (đ)', angle: -90, position: 'insideLeft' }}
                  />
                  <YAxis 
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 12 }}
                    label={{ value: 'Số ca', angle: 90, position: 'insideRight' }}
                  />
                  <Tooltip 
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
                  <Bar yAxisId="left" dataKey="revenue" fill="#3B82F6" name="Doanh thu (đ)" />
                  <Bar yAxisId="right" dataKey="count" fill="#10B981" name="Số ca" />
                </BarChart>
              </ResponsiveContainer>
            </>
          ) : (
            <div className="text-center py-12 text-gray-500">
              Không có dữ liệu thống kê
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminStatistics;





