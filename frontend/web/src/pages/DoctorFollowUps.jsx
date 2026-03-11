import React, { useEffect, useState } from 'react'
import { toast } from 'react-hot-toast'
import { followUpService } from '../services/api'
import DoctorLayout from '../components/DoctorLayout'
import { useNavigate } from 'react-router-dom'

const DoctorFollowUps = () => {
  const [followUps, setFollowUps] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    loadFollowUps()
  }, [selectedDate, statusFilter])

  const loadFollowUps = async () => {
    try {
      setLoading(true)
      // Nếu không có filter status, mặc định chỉ lấy follow-up chưa hoàn thành
      // (scheduled, confirmed) để bác sĩ thấy các lịch hẹn cần xử lý
      const statusToSend = statusFilter || undefined
      const res = await followUpService.getDoctorFollowUps(selectedDate || undefined, statusToSend)
      
      // Backend đã sort theo ngày, nhưng đảm bảo frontend cũng sort để chắc chắn
      // Lọc thêm: nếu không có filter, chỉ hiển thị follow-up chưa hoàn thành
      let filtered = res.follow_ups || []
      if (!statusFilter) {
        filtered = filtered.filter(fu => fu.status === 'scheduled' || fu.status === 'confirmed')
      }
      
      const sorted = filtered.sort((a, b) => {
        const dateA = new Date(a.scheduled_date + ' ' + (a.scheduled_time || '00:00:00'))
        const dateB = new Date(b.scheduled_date + ' ' + (b.scheduled_time || '00:00:00'))
        return dateA - dateB
      })
      setFollowUps(sorted)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không tải được danh sách follow-up')
    } finally {
      setLoading(false)
    }
  }

  const handleComplete = async (id) => {
    if (!window.confirm('Xác nhận hoàn thành tái khám này?')) return

    try {
      await followUpService.complete(id)
      toast.success('Đã đánh dấu hoàn thành')
      loadFollowUps()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Thất bại')
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A'
    return new Date(dateStr).toLocaleDateString('vi-VN')
  }

  const formatTime = (timeStr) => {
    if (!timeStr) return ''
    return timeStr.slice(0, 5)
  }

  const getStatusBadge = (status) => {
    const badges = {
      scheduled: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
      no_show: 'bg-gray-100 text-gray-800'
    }
    const labels = {
      scheduled: 'Đã hẹn',
      confirmed: 'Đã xác nhận',
      completed: 'Đã hoàn thành',
      cancelled: 'Đã hủy',
      no_show: 'Không đến'
    }
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${badges[status] || badges.scheduled}`}>
        {labels[status] || status}
      </span>
    )
  }

  return (
    <DoctorLayout>
      <div className="p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Lịch hẹn tái khám</h1>

        <div className="mb-4 flex gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Lọc theo ngày</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Trạng thái</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Tất cả (chưa hoàn thành)</option>
              <option value="scheduled">Đã hẹn</option>
              <option value="confirmed">Đã xác nhận</option>
              <option value="completed">Đã hoàn thành</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">
              💡 Mặc định hiển thị follow-up chưa hoàn thành. Chọn "Đã hoàn thành" để xem lịch sử.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          </div>
        ) : followUps.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600">Không có lịch hẹn tái khám nào</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bệnh nhân</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ngày hẹn</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Lý do</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Thao tác</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {followUps.map((fu) => (
                  <tr key={fu.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {fu.Patient?.Profile?.full_name || 'N/A'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {fu.Patient?.Profile?.phone || ''}
                        </div>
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
                      {fu.notes && (
                        <div className="text-xs text-gray-500 mt-1">
                          {fu.notes}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(fu.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        <button
                          onClick={() => navigate(`/doctor/patients/${fu.Patient?.id}/record`)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          Xem hồ sơ
                        </button>
                        {fu.status === 'confirmed' && (
                          <button
                            onClick={() => handleComplete(fu.id)}
                            className="text-green-600 hover:text-green-900"
                          >
                            Hoàn thành
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DoctorLayout>
  )
}

export default DoctorFollowUps

