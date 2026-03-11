import React, { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Calendar, Clock, CheckCircle, AlertCircle, ArrowLeft, FileText, CreditCard, FlaskConical, Heart } from 'lucide-react'
import api from '../services/api'

const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
const formatDate = (date) => date ? new Date(date).toLocaleDateString('vi-VN') : '—'
const formatTimeRange = (time) => {
  if (!time) return '—'
  const [hour, minute] = time.split(':')
  const endHour = pad((Number(hour) + 1) % 24)
  return `${hour}:${minute} - ${endHour}:${minute}`
}

const statusMap = {
  confirmed: { text: 'Đã xác nhận', className: 'bg-green-100 text-green-800 border-green-200' },
  pending: { text: 'Đang chờ', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  completed: { text: 'Hoàn thành', className: 'bg-blue-100 text-blue-800 border-blue-200' },
  cancelled: { text: 'Đã hủy', className: 'bg-red-100 text-red-800 border-red-200' }
}

const PackageBookingReceipt = () => {
  const [searchParams] = useSearchParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      const bid = searchParams.get('bid')
      if (!bid) {
        setError('Không tìm thấy mã đặt lịch')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        const res = await api.get(`/booking/package/booking/${bid}`)
        const booking = res.data?.booking
        if (!booking) {
          throw new Error('Không tìm thấy thông tin đặt lịch')
        }
        let packageInfo = null
        try {
          const endpoint = booking.package_type === 'health'
            ? `/health-packages/${booking.package_id}`
            : `/lab-packages/${booking.package_id}`
          const pkgRes = await api.get(endpoint)
          packageInfo = pkgRes.data
        } catch (pkgErr) {
          console.warn('Không tải được thông tin gói', pkgErr)
        }
        setData({ booking, packageInfo })
      } catch (e) {
        setError(e.response?.data?.message || e.message || 'Không tải được phiếu')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [searchParams])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Đang tải phiếu đặt lịch...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-3xl shadow-xl p-8 text-center border border-red-100">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Không thể tải phiếu</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <Link
              to="/products?type=lab"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold hover:from-blue-700 hover:to-purple-700 transition-all"
            >
              <ArrowLeft className="h-4 w-4" />
              Quay lại trang đặt lịch
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const booking = data?.booking
  const packageInfo = data?.packageInfo
  if (!booking) return null

  const Icon = booking.package_type === 'health' ? Heart : FlaskConical
  const statusBadge = statusMap[booking.status] || statusMap.pending

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 via-white to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/products?type=lab"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại đặt lịch
          </Link>
          <div className={`px-4 py-1.5 rounded-full text-sm font-semibold border ${statusBadge.className}`}>
            {statusBadge.text}
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-white/60">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-wide text-white/80 mb-1">Phiếu đặt lịch gói</p>
              <h1 className="text-3xl font-bold">
                {packageInfo?.name || `Gói ${booking.package_type === 'health' ? 'khám sức khỏe' : 'xét nghiệm'}`}
              </h1>
              {packageInfo?.code && (
                <p className="text-sm text-white/80 mt-1">Mã gói: {packageInfo.code}</p>
              )}
            </div>
            <div className="bg-white/15 p-3 rounded-2xl">
              <Icon className="h-10 w-10 text-white" />
            </div>
          </div>

          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                <div className="flex items-center gap-3 mb-2">
                  <Calendar className="h-5 w-5 text-blue-600" />
                  <span className="text-sm font-semibold text-gray-600">Ngày thực hiện</span>
                </div>
                <p className="text-xl font-bold text-gray-900">{formatDate(booking.appointment_date)}</p>
              </div>
              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                <div className="flex items-center gap-3 mb-2">
                  <Clock className="h-5 w-5 text-purple-600" />
                  <span className="text-sm font-semibold text-gray-600">Khung giờ dự kiến</span>
                </div>
                <p className="text-xl font-bold text-gray-900">{formatTimeRange(booking.appointment_time)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-gray-100 p-4">
                <p className="text-sm font-semibold text-gray-600 mb-2">Phương thức thanh toán</p>
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-emerald-50 rounded-2xl">
                    <CreditCard className="h-6 w-6 text-emerald-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Chuyển khoản QR Sepay</p>
                    <p className="text-sm text-gray-500">Đã thanh toán tự động</p>
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-gray-100 p-4">
                <p className="text-sm font-semibold text-gray-600 mb-2">Ghi chú</p>
                <p className="text-gray-700">
                  {booking.notes || 'Không có ghi chú thêm'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 flex items-start gap-3">
              <FileText className="h-6 w-6 text-blue-600 mt-1" />
              <p className="text-sm text-blue-900">
                Phiếu đã được xác nhận. Bạn sẽ nhận thông báo khi đến ngày thực hiện. Nếu cần thay đổi lịch, vui lòng liên hệ nhân viên hỗ trợ.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PackageBookingReceipt

