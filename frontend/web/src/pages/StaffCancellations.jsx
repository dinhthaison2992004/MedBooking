import React, { useEffect, useState } from 'react'
import { staffBookingService } from '../services/api'
import { CalendarDays, XCircle, RefreshCcw, Banknote } from 'lucide-react'
import toast from 'react-hot-toast'

const StaffCancellations = () => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [actingId, setActingId] = useState(null)

  const load = async () => {
    try {
      setLoading(true)
      const data = await staffBookingService.listAppointments({ status: 'cancelled' })
      setRows(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Load cancellations error:', err)
      toast.error(err?.response?.data?.message || 'Không tải được danh sách hủy')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const formatDateTime = (d) => {
    if (!d) return '—'
    const date = new Date(d)
    return `${date.toLocaleDateString('vi-VN')} ${date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
  }

  const handleConfirm = async (id) => {
    try {
      setActingId(id)
      await staffBookingService.confirmCancel(id, { note: 'Nhân viên xác nhận hủy' })
      toast.success('Đã xác nhận hủy/hoàn tiền')
      load()
    } catch (err) {
      console.error('Confirm cancel error:', err)
      toast.error(err?.response?.data?.message || 'Xác nhận hủy thất bại')
    } finally {
      setActingId(null)
    }
  }

  const handleReject = async (id) => {
    const noteInput = window.prompt('Nhập lý do từ chối hủy', 'Lịch sát giờ khám / đã check-in')
    if (noteInput === null) return
    try {
      setActingId(id)
      await staffBookingService.rejectCancel(id, { note: noteInput || 'Nhân viên từ chối hủy' })
      toast.success('Đã từ chối yêu cầu hủy')
      load()
    } catch (err) {
      console.error('Reject cancel error:', err)
      toast.error(err?.response?.data?.message || 'Từ chối hủy thất bại')
    } finally {
      setActingId(null)
    }
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-red-100 text-red-600 rounded-xl"><XCircle className="w-6 h-6" /></div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Quản lý phiếu hủy</h1>
            <p className="text-gray-500 text-sm">Duyệt / từ chối các yêu cầu hủy của bệnh nhân</p>
          </div>
        </div>
        <button
          onClick={load}
          className="px-4 py-2 bg-white border border-gray-200 rounded-lg shadow-sm hover:bg-gray-50 flex items-center gap-2"
        >
          <RefreshCcw className="w-4 h-4" /> Tải lại
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-red-600 to-pink-600 px-6 py-4 text-white flex items-center gap-2">
          <Banknote className="w-5 h-5" />
          <span className="font-semibold">Phiếu yêu cầu hủy</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500">Đang tải...</div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-gray-500">Không có phiếu hủy nào</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600">Mã phiếu</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600">Bệnh nhân</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600">Bác sĩ</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600">Khung giờ</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600">Lý do hủy</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600">Ngân hàng</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600">Trạng thái</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600">Thao tác</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {rows.map((a) => (
                  <tr key={a.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 text-sm font-semibold text-gray-900">#{a.id}</td>
                    <td className="px-6 py-3 text-sm text-gray-900">
                      <div className="font-semibold">{a.Patient?.Profile?.full_name || 'N/A'}</div>
                      <div className="text-gray-500 text-xs">{a.Patient?.Profile?.phone || ''}</div>
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-900">
                      {a.AppointmentSlot?.Doctor?.Profile?.full_name || 'N/A'}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-900">
                      {formatDateTime(a.AppointmentSlot?.start_at)} - {formatDateTime(a.AppointmentSlot?.end_at)}
                    </td>
                    <td className="px-6 py-3 text-sm text-gray-900 max-w-xs truncate">{a.cancel_reason || '—'}</td>
                    <td className="px-6 py-3 text-sm text-gray-900">
                      <div>{a.refund_bank_name || '—'}</div>
                      <div className="text-xs text-gray-500">{a.refund_account_name || ''}</div>
                      <div className="text-xs text-gray-500">{a.refund_account_number || ''}</div>
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap">
                      {a.refund_status === 'pending' ? (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">
                          Chờ xác nhận
                        </span>
                      ) : a.refund_status === 'refunded' ? (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                          Đã duyệt
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-600 border border-gray-200">
                          Đã từ chối
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3 whitespace-nowrap flex gap-2">
                      {a.refund_status === 'pending' ? (
                        <>
                          <button
                            onClick={() => handleConfirm(a.id)}
                            disabled={actingId === a.id}
                            className="px-3 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg shadow hover:opacity-90 disabled:opacity-60"
                          >
                            {actingId === a.id ? 'Đang xử lý...' : 'Duyệt hủy'}
                          </button>
                          <button
                            onClick={() => handleReject(a.id)}
                            disabled={actingId === a.id}
                            className="px-3 py-2 text-sm font-semibold text-white bg-amber-500 rounded-lg shadow hover:opacity-90 disabled:opacity-60"
                          >
                            {actingId === a.id ? 'Đang xử lý...' : 'Từ chối'}
                          </button>
                        </>
                      ) : (
                        <span className="text-sm text-gray-500">—</span>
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
  )
}

export default StaffCancellations


