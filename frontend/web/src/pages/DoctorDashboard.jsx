import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, CalendarPlus, Clock, User, Phone, Stethoscope, CheckCircle, TrendingUp, Users, Sparkles, Activity } from 'lucide-react'
import DoctorLayout from '../components/DoctorLayout'
import { doctorAppointmentsService } from '../services/api'
import { useAuth } from '../hooks/useAuth'

const DoctorDashboard = () => {
  const { user } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [weekSummary, setWeekSummary] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [today, week] = await Promise.all([
        doctorAppointmentsService.getToday(),
        doctorAppointmentsService.getWeek()
      ])
      setAppointments(today || [])
      setWeekSummary(week?.byDay || [])
    } catch (error) {
      console.error('Error loading dashboard:', error)
      setAppointments([]); setWeekSummary([])
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  }
  
  const markCompleted = async (id) => {
    try {
      await doctorAppointmentsService.updateStatus(id, 'completed')
      await loadData()
    } catch (e) {
      console.error('Mark completed failed', e)
      alert(e?.response?.data?.message || 'Cập nhật trạng thái thất bại')
    }
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('vi-VN')
  }

  // Tính toán thống kê
  const stats = {
    today: appointments.length,
    confirmed: appointments.filter(a => a.status === 'confirmed').length,
    completed: appointments.filter(a => a.status === 'completed').length,
    weekTotal: weekSummary.reduce((sum, d) => sum + (d.pending || 0) + (d.confirmed || 0) + (d.completed || 0) + (d.cancelled || 0), 0)
  }

  return (
    <DoctorLayout>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 via-white to-purple-50 p-6">
        {/* Header */}
        <div className="mb-8">
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50">
            <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-8 py-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>
              
              <div className="relative z-10">
                <h1 className="text-3xl font-bold text-white mb-2 flex items-center">
                  <Stethoscope className="h-8 w-8 mr-3" />
                  Dashboard Bác Sĩ
                </h1>
                <p className="text-blue-100 text-lg">Quản lý lịch làm việc và ca khám của bạn</p>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg p-6 border-2 border-white/50 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Ca khám hôm nay</p>
                <p className="text-3xl font-bold text-gray-900">{stats.today}</p>
              </div>
              <div className="bg-blue-100 p-4 rounded-xl">
                <CalendarDays className="h-8 w-8 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg p-6 border-2 border-white/50 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Đã xác nhận</p>
                <p className="text-3xl font-bold text-gray-900">{stats.confirmed}</p>
              </div>
              <div className="bg-green-100 p-4 rounded-xl">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg p-6 border-2 border-white/50 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Đã hoàn thành</p>
                <p className="text-3xl font-bold text-gray-900">{stats.completed}</p>
              </div>
              <div className="bg-purple-100 p-4 rounded-xl">
                <Activity className="h-8 w-8 text-purple-600" />
              </div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg p-6 border-2 border-white/50 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Tổng ca tuần</p>
                <p className="text-3xl font-bold text-gray-900">{stats.weekTotal}</p>
              </div>
              <div className="bg-orange-100 p-4 rounded-xl">
                <TrendingUp className="h-8 w-8 text-orange-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Link
            to="/doctor/schedule"
            className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg p-6 border-2 border-white/50 hover:shadow-xl transition-all hover:scale-105 group"
          >
            <div className="flex items-center">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-4 rounded-xl mr-4 group-hover:scale-110 transition-transform">
                <CalendarDays className="h-8 w-8 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">Lịch làm việc</h3>
                <p className="text-gray-600 text-sm">Xem lịch làm việc hiện tại</p>
              </div>
            </div>
          </Link>

          <Link
            to="/doctor/schedule/register"
            className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg p-6 border-2 border-white/50 hover:shadow-xl transition-all hover:scale-105 group"
          >
            <div className="flex items-center">
              <div className="bg-gradient-to-br from-green-500 to-green-600 p-4 rounded-xl mr-4 group-hover:scale-110 transition-transform">
                <CalendarPlus className="h-8 w-8 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">Đăng ký lịch</h3>
                <p className="text-gray-600 text-sm">Đăng ký lịch làm tuần tới</p>
              </div>
            </div>
          </Link>

          <Link
            to="/doctor/appointments/week"
            className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg p-6 border-2 border-white/50 hover:shadow-xl transition-all hover:scale-105 group"
          >
            <div className="flex items-center">
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-4 rounded-xl mr-4 group-hover:scale-110 transition-transform">
                <Clock className="h-8 w-8 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">Ca khám tuần</h3>
                <p className="text-gray-600 text-sm">Xem danh sách để chuẩn bị</p>
              </div>
            </div>
          </Link>
        </div>

        {/* Today's Appointments */}
        <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50 mb-8">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Sparkles className="h-6 w-6 mr-2" />
              Ca khám hôm nay
            </h2>
          </div>
          {loading ? (
            <div className="p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Đang tải...</p>
            </div>
          ) : appointments.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Bệnh nhân</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Thời gian</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Trạng thái</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Hành động</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {appointments.map((a) => (
                    <tr key={a.id} className="hover:bg-blue-50/50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="bg-blue-100 p-2 rounded-lg mr-3">
                            <User className="h-5 w-5 text-blue-600" />
                          </div>
                          <span className="text-sm font-semibold text-gray-900">{a.patient}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 font-medium">{formatDate(a.start_at)}</div>
                        <div className="text-sm text-gray-500">{formatTime(a.start_at)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                          a.status === 'confirmed' ? 'bg-green-100 text-green-800' 
                          : a.status === 'completed' ? 'bg-blue-100 text-blue-800'
                          : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {a.status === 'confirmed' ? 'Đã xác nhận' 
                           : a.status === 'completed' ? 'Hoàn thành'
                           : 'Chờ xác nhận'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                        <Link 
                          to={`/doctor/patients/${a.patient_id}/record`} 
                          className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all font-medium shadow-md hover:shadow-lg"
                        >
                          <Users className="h-4 w-4 mr-1" />
                          Hồ sơ
                        </Link>
                        <button
                          disabled={a.status === 'completed'}
                          onClick={() => markCompleted(a.id)}
                          className={`inline-flex items-center px-4 py-2 rounded-lg font-medium transition-all shadow-md hover:shadow-lg ${
                            a.status === 'completed' 
                              ? 'bg-gray-200 text-gray-500 cursor-not-allowed' 
                              : 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white hover:from-emerald-700 hover:to-emerald-800'
                          }`}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Hoàn thành
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center">
              <div className="bg-gray-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <CalendarDays className="h-10 w-10 text-gray-400" />
              </div>
              <p className="text-gray-600 font-medium">Không có ca khám nào hôm nay</p>
            </div>
          )}
        </div>

        {/* Week Summary */}
        <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50">
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-4">
            <h2 className="text-xl font-bold text-white flex items-center">
              <TrendingUp className="h-6 w-6 mr-2" />
              Tổng quan tuần này
            </h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-7 gap-4">
            {weekSummary.length > 0 ? (
              weekSummary.map((d) => (
                <div key={d.date} className="bg-gradient-to-br from-gray-50 to-white rounded-xl p-4 border-2 border-gray-100 hover:shadow-lg transition-all text-center">
                  <div className="text-sm font-semibold text-gray-700 mb-3">{formatDate(d.date)}</div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-600">Chờ:</span>
                      <span className="font-bold text-yellow-600">{d.pending || 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-600">Xác nhận:</span>
                      <span className="font-bold text-green-600">{d.confirmed || 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-600">Hoàn thành:</span>
                      <span className="font-bold text-blue-600">{d.completed || 0}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-600">Hủy:</span>
                      <span className="font-bold text-red-600">{d.cancelled || 0}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-7 text-center py-8 text-gray-500">
                <CalendarDays className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p>Không có dữ liệu tuần này</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DoctorLayout>
  )
}

export default DoctorDashboard
