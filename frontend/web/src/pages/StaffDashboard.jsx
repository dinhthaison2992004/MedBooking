import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { staffDashboardService, followUpService, staffBookingService } from '../services/api'
import { CalendarDays, Users, CheckCircle, Clock, XCircle, AlertCircle, FileText, FlaskConical, DollarSign, Ban } from 'lucide-react'
import toast from 'react-hot-toast'

const StaffDashboard = () => {
  const [todayStats, setTodayStats] = useState(null)
  const [followUps, setFollowUps] = useState([])
  const [cancelledAppointments, setCancelledAppointments] = useState([])
  const [loadingStats, setLoadingStats] = useState(true)
  const [loadingFollowUps, setLoadingFollowUps] = useState(true)
  const [loadingCancelled, setLoadingCancelled] = useState(false)
  const [confirmingId, setConfirmingId] = useState(null)
  const [followUpFilter, setFollowUpFilter] = useState('all')
  const [cancelledFilter, setCancelledFilter] = useState('all') // all | doctor_id maybe later

  useEffect(() => {
    loadTodayStats()
    loadFollowUps()
    loadCancelled()
  }, [])

  useEffect(() => {
    loadFollowUps()
  }, [followUpFilter])
  const loadCancelled = async () => {
    try {
      setLoadingCancelled(true)
      const params = cancelledFilter === 'all' ? {} : { status: cancelledFilter }
      // luôn lọc đã hủy
      params.status = 'cancelled'
      const data = await staffBookingService.listAppointments(params)
      setCancelledAppointments(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Failed to load cancelled appointments:', err)
      toast.error('Không tải được phiếu đã hủy')
    } finally {
      setLoadingCancelled(false)
    }
  }


  const loadTodayStats = async () => {
    try {
      setLoadingStats(true)
      const data = await staffDashboardService.getTodayStats()
      setTodayStats(data)
    } catch (err) {
      console.error('Failed to load today stats:', err)
      toast.error('Không tải được thống kê hôm nay')
    } finally {
      setLoadingStats(false)
    }
  }

  const loadFollowUps = async () => {
    try {
      setLoadingFollowUps(true)
      const params = {}
      if (followUpFilter !== 'all') {
        params.status = followUpFilter
      }
      const data = await staffDashboardService.getAllFollowUps(params)
      setFollowUps(data.follow_ups || [])
    } catch (err) {
      console.error('Failed to load follow-ups:', err)
      toast.error('Không tải được danh sách tái khám')
    } finally {
      setLoadingFollowUps(false)
    }
  }

  const handleConfirm = async (id, appointmentId = null) => {
    try {
      await followUpService.confirm(id, appointmentId)
      toast.success('Đã xác nhận bệnh nhân đến tái khám')
      loadFollowUps()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Xác nhận thất bại')
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A'
    return new Date(dateStr).toLocaleDateString('vi-VN')
  }

  const getStatusBadge = (status) => {
    const badges = {
      scheduled: 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-white border-2 border-yellow-300',
      confirmed: 'bg-gradient-to-r from-blue-500 to-blue-600 text-white border-2 border-blue-300',
      completed: 'bg-gradient-to-r from-green-500 to-green-600 text-white border-2 border-green-300',
      cancelled: 'bg-gradient-to-r from-red-500 to-red-600 text-white border-2 border-red-300',
      no_show: 'bg-gradient-to-r from-gray-500 to-gray-600 text-white border-2 border-gray-300'
    }
    const labels = {
      scheduled: 'Đã hẹn',
      confirmed: 'Đã xác nhận',
      completed: 'Đã hoàn thành',
      cancelled: 'Đã hủy',
      no_show: 'Không đến'
    }
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-bold ${badges[status] || badges.scheduled}`}>
        {labels[status] || status}
      </span>
    )
  }

  const formatDateTime = (dateStr) => {
    if (!dateStr) return 'N/A'
    const d = new Date(dateStr)
    return `${d.toLocaleDateString('vi-VN')} ${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
  }

  const handleConfirmCancel = async (id) => {
    try {
      setConfirmingId(id)
      await staffBookingService.confirmCancel(id, { note: 'Nhân viên xác nhận hủy' })
      toast.success('Đã xác nhận hủy/hoàn tiền')
      loadCancelled()
      loadTodayStats()
    } catch (err) {
      console.error('Confirm cancel error:', err)
      toast.error(err?.response?.data?.message || 'Xác nhận hủy thất bại')
    } finally {
      setConfirmingId(null)
    }
  }

  const handleRejectCancel = async (id) => {
    try {
      const noteInput = window.prompt('Nhập lý do từ chối hủy', 'Lịch sát giờ khám / đã check-in')
      if (noteInput === null) return
      setConfirmingId(id)
      await staffBookingService.rejectCancel(id, { note: noteInput || 'Nhân viên từ chối hủy' })
      toast.success('Đã từ chối yêu cầu hủy')
      loadCancelled()
      loadTodayStats()
    } catch (err) {
      console.error('Reject cancel error:', err)
      toast.error(err?.response?.data?.message || 'Từ chối hủy thất bại')
    } finally {
      setConfirmingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
              Dashboard Nhân Viên
            </h1>
            <p className="text-gray-600 text-lg">Quản lý và theo dõi công việc hôm nay</p>
          </div>
          <Link
            to="/staff/cancellations"
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-xl shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1"
          >
            <Ban className="w-5 h-5" />
            <span className="font-semibold">Quản lý phiếu hủy</span>
          </Link>
        </div>
      </div>

      {/* Today Stats */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
            <CalendarDays className="w-6 h-6 text-white" />
          </div>
          Số ca khám hôm nay
        </h2>
        
        {loadingStats ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl shadow-lg p-6 animate-pulse border border-gray-100">
                <div className="h-4 bg-gray-200 rounded w-20 mb-4"></div>
                <div className="h-10 bg-gray-200 rounded w-16"></div>
              </div>
            ))}
          </div>
        ) : todayStats ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            <div className="bg-white rounded-2xl shadow-xl p-6 border-2 border-blue-200 hover:shadow-2xl transition-all transform hover:-translate-y-1">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                  <Users className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-sm font-semibold text-gray-600 mb-2">Tổng cộng</p>
              <p className="text-3xl font-bold text-blue-600">{todayStats.total}</p>
            </div>
            <div className="bg-white rounded-2xl shadow-xl p-6 border-2 border-yellow-200 hover:shadow-2xl transition-all transform hover:-translate-y-1">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl shadow-lg">
                  <Clock className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-sm font-semibold text-gray-600 mb-2">Chờ xác nhận</p>
              <p className="text-3xl font-bold text-yellow-600">{todayStats.pending}</p>
            </div>
            <div className="bg-white rounded-2xl shadow-xl p-6 border-2 border-blue-200 hover:shadow-2xl transition-all transform hover:-translate-y-1">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-sm font-semibold text-gray-600 mb-2">Đã xác nhận</p>
              <p className="text-3xl font-bold text-blue-600">{todayStats.confirmed}</p>
            </div>
            <div className="bg-white rounded-2xl shadow-xl p-6 border-2 border-purple-200 hover:shadow-2xl transition-all transform hover:-translate-y-1">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg">
                  <AlertCircle className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-sm font-semibold text-gray-600 mb-2">Đã đến</p>
              <p className="text-3xl font-bold text-purple-600">{todayStats.checked_in}</p>
            </div>
            <div className="bg-white rounded-2xl shadow-xl p-6 border-2 border-green-200 hover:shadow-2xl transition-all transform hover:-translate-y-1">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-sm font-semibold text-gray-600 mb-2">Đã khám</p>
              <p className="text-3xl font-bold text-green-600">{todayStats.completed}</p>
            </div>
            <div className="bg-white rounded-2xl shadow-xl p-6 border-2 border-red-200 hover:shadow-2xl transition-all transform hover:-translate-y-1">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-lg">
                  <XCircle className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-sm font-semibold text-gray-600 mb-2">Đã hủy</p>
              <p className="text-3xl font-bold text-red-600">{todayStats.cancelled}</p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center border border-gray-100">
            <p className="text-gray-500 text-lg">Không có dữ liệu</p>
          </div>
        )}
      </div>

      {/* All Follow-ups */}
      <div className="mb-8">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <CalendarDays className="w-6 h-6" />
                Tất cả lịch tái khám
              </h2>
              <select
                value={followUpFilter}
                onChange={(e) => setFollowUpFilter(e.target.value)}
                className="px-4 py-2 bg-white/20 backdrop-blur-sm border border-white/30 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
              >
                <option value="all" className="text-gray-900">Tất cả trạng thái</option>
                <option value="scheduled" className="text-gray-900">Đã hẹn</option>
                <option value="confirmed" className="text-gray-900">Đã xác nhận</option>
                <option value="completed" className="text-gray-900">Đã hoàn thành</option>
                <option value="cancelled" className="text-gray-900">Đã hủy</option>
                <option value="no_show" className="text-gray-900">Không đến</option>
              </select>
            </div>
          </div>

          {loadingFollowUps ? (
            <div className="bg-white p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Đang tải...</p>
            </div>
          ) : followUps.length === 0 ? (
            <div className="bg-white p-12 text-center">
              <CalendarDays className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 text-lg">Không có lịch tái khám nào</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Bệnh nhân</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Bác sĩ</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Ngày hẹn</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Lý do</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Trạng thái</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {followUps.map((fu) => (
                    <tr key={fu.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-semibold text-gray-900">
                            {fu.Patient?.Profile?.full_name || 'N/A'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {fu.Patient?.Profile?.phone || ''}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {fu.Doctor?.Profile?.full_name || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {formatDate(fu.scheduled_date)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900 max-w-xs truncate">
                          {fu.reason || 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(fu.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        {fu.status === 'scheduled' && (
                          <button
                            onClick={() => handleConfirm(fu.id, fu.appointment_id)}
                            className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all shadow-md hover:shadow-lg font-semibold"
                          >
                            Xác nhận đến
                          </button>
                        )}
                        {fu.status === 'confirmed' && (
                          <span className="text-green-600 font-semibold">Đã xác nhận</span>
                        )}
                        {fu.status === 'completed' && (
                          <span className="text-gray-500 font-semibold">Hoàn thành</span>
                        )}
                        {fu.status === 'cancelled' && (
                          <span className="text-red-500 font-semibold">Đã hủy</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Hủy chuyển sang trang riêng: /staff/cancellations */}

      {/* Quick Links */}
      <div>
        <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
          <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl shadow-lg">
            <FileText className="w-6 h-6 text-white" />
          </div>
          Truy cập nhanh
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link to="/staff/follow-ups" className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all transform hover:-translate-y-1 text-white group">
            <div className="flex items-center mb-4">
              <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm group-hover:bg-white/30 transition-all">
                <CheckCircle className="w-6 h-6" />
              </div>
            </div>
            <div className="text-xl font-bold mb-2">Xác nhận tái khám</div>
            <div className="text-green-100 text-sm">Xác nhận bệnh nhân đến tái khám</div>
          </Link>
          <Link to="/staff/orders" className="bg-gradient-to-br from-yellow-500 to-orange-600 rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all transform hover:-translate-y-1 text-white group">
            <div className="flex items-center mb-4">
              <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm group-hover:bg-white/30 transition-all">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>
            <div className="text-xl font-bold mb-2">Đơn cần thanh toán</div>
            <div className="text-yellow-100 text-sm">Xem và cập nhật trạng thái đơn</div>
          </Link>
          <Link to="/staff/lab" className="bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all transform hover:-translate-y-1 text-white group">
            <div className="flex items-center mb-4">
              <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm group-hover:bg-white/30 transition-all">
                <FlaskConical className="w-6 h-6" />
              </div>
            </div>
            <div className="text-xl font-bold mb-2">Xét nghiệm</div>
            <div className="text-purple-100 text-sm">Quản lý kết quả xét nghiệm</div>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default StaffDashboard
