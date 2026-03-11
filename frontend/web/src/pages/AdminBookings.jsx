import React, { useEffect, useState } from 'react'
import { adminService } from '../services/adminApi'

const AdminBookings = () => {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await adminService.getAllBookings()
        setItems(Array.isArray(res) ? res : [])
      } catch (e) {
        setError(e.response?.data?.message || 'Không tải được danh sách phiếu')
      } finally { setLoading(false) }
    }
    load()
  }, [])

  const fmtDate = (d) => new Date(d).toLocaleDateString('vi-VN')
  const fmtTime = (d) => new Date(d).toLocaleTimeString('vi-VN', { hour:'2-digit', minute:'2-digit' })

  if (loading) return (
    <div className="min-h-[40vh] flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  )
  
  if (error) return (
    <div className="max-w-6xl mx-auto p-4">
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">{error}</div>
    </div>
  )

  return (
    <div className="p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Phiếu Đặt Lịch</h1>
        <div className="bg-white rounded-xl shadow overflow-x-auto border border-gray-100">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Mã</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Người đặt</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Bác sĩ</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Ngày</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Giờ</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Phòng</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Hình thức</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Trạng thái</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Ngày tạo</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => {
                const slot = it.AppointmentSlot
                const patientName = it.Patient?.Profile?.full_name || '—'
                const doctorName = slot?.Doctor?.Profile?.full_name || `#${slot?.doctor_id || '—'}`
                const dateStr = slot?.start_at ? fmtDate(slot.start_at) : '—'
                const timeStr = slot?.start_at && slot?.end_at ? `${fmtTime(slot.start_at)} - ${fmtTime(slot.end_at)}` : '—'
                const roomStr = slot?.Room?.name || slot?.Room?.code || '—'
                const method = it.reason === 'BHYT' ? 'BHYT' : (it.reason || '—')
                return (
                  <tr key={it.id} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-800">{it.id}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{patientName}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{doctorName}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{dateStr}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{timeStr}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{roomStr}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{method}</td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        it.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                        it.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        it.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                        it.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>{
                        it.status === 'confirmed' ? 'Đã xác nhận' :
                        it.status === 'pending' ? 'Đang chờ' :
                        it.status === 'completed' ? 'Hoàn thành' :
                        it.status === 'cancelled' ? 'Đã hủy' :
                        it.status === 'no_show' ? 'Không đến' :
                        it.status
                      }</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-800">{fmtDate(it.created_at)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!items.length && (<div className="p-6 text-center text-gray-600">Chưa có phiếu nào</div>)}
        </div>
      </div>
  )
}

export default AdminBookings
