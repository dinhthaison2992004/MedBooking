import React, { useEffect, useState } from 'react'
import { toast } from 'react-hot-toast'
import { followUpService } from '../services/api'
import { CalendarDays, User, Phone, FileText, CheckCircle } from 'lucide-react'

const StaffFollowUps = () => {
  const [followUps, setFollowUps] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])

  useEffect(() => {
    loadFollowUps()
  }, [selectedDate])

  const loadFollowUps = async () => {
    try {
      setLoading(true)
      const res = await followUpService.getPending(selectedDate)
      setFollowUps(res.follow_ups || [])
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không tải được danh sách follow-up')
    } finally {
      setLoading(false)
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent mb-2">
          Xác nhận bệnh nhân đến tái khám
        </h1>
        <p className="text-gray-600 text-lg">Quản lý và xác nhận lịch tái khám của bệnh nhân</p>
      </div>

      {/* Filter */}
      <div className="mb-6 bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
        <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-green-600" />
          Lọc theo ngày
        </label>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent w-full max-w-xs transition-all"
        />
      </div>

      {/* Table */}
      {loading ? (
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center border border-gray-100">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang tải...</p>
        </div>
      ) : followUps.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center border border-gray-100">
          <CalendarDays className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Không có follow-up nào cần xác nhận</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <CheckCircle className="w-6 h-6" />
              Danh sách tái khám
            </h2>
          </div>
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
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg">
                          <User className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-gray-900">
                            {fu.Patient?.Profile?.full_name || 'N/A'}
                          </div>
                          <div className="text-sm text-gray-500 flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {fu.Patient?.Profile?.phone || ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 font-medium">
                        {fu.Doctor?.Profile?.full_name || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 font-medium">
                        {formatDate(fu.scheduled_date)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <div className="text-sm text-gray-900 max-w-xs truncate">
                          {fu.reason || 'N/A'}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(fu.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {fu.status === 'scheduled' && (
                        <button
                          onClick={() => handleConfirm(fu.id, fu.appointment_id)}
                          className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-md hover:shadow-lg font-semibold"
                        >
                          Xác nhận đến
                        </button>
                      )}
                      {fu.status === 'confirmed' && (
                        <span className="text-green-600 font-semibold">Đã xác nhận</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default StaffFollowUps
