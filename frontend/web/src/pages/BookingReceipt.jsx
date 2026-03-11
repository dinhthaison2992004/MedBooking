import React, { useEffect, useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { Printer, Calendar, Clock, User, MapPin, FileText, CheckCircle, ArrowLeft, CreditCard, XCircle } from 'lucide-react'
import api from '../services/api'

const BookingReceipt = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [receipt, setReceipt] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancelModal, setCancelModal] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [bankName, setBankName] = useState('')
  const [bankAccountName, setBankAccountName] = useState('')
  const [bankAccountNumber, setBankAccountNumber] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false) // Track if this appointment is being cancelled
  const [selectedTab, setSelectedTab] = useState('receipt') // receipt, processing, cancelled
  const [appointments, setAppointments] = useState({ processing: [], cancelled: [] })
  const [loadingAppointments, setLoadingAppointments] = useState(false)
  const [cancellingIds, setCancellingIds] = useState([]) // Track appointments being cancelled

  const loadReceipt = async () => {
    setLoading(true)
    try {
      const id = searchParams.get('id') || searchParams.get('aid')
      if (id) {
        const res = await api.get(`/booking/${id}`)
        const appt = res.data
        const slot = appt?.AppointmentSlot
        const patient = appt?.Patient
        const profile = patient?.Profile
        const doctor = slot?.Doctor
        const doctorProfile = doctor?.Profile
        const room = slot?.Room

        setReceipt({
          appointmentId: appt?.id,
          method: appt?.reason || 'BHYT',
          doctorName: doctorProfile?.full_name || `Bác sĩ #${slot?.doctor_id || '—'}`,
          doctorId: slot?.doctor_id,
          patientName: profile?.full_name || '—',
          patientPhone: profile?.phone || '—',
          date: slot?.start_at ? new Date(slot.start_at).toISOString().split('T')[0] : '',
          time: slot?.start_at && slot?.end_at ? `${new Date(slot.start_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - ${new Date(slot.end_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}` : '',
          slotId: slot?.id,
          createdAt: appt?.created_at || appt?.updated_at || new Date().toISOString(),
          orderNo: appt?.order_no || appt?.SlotSeat?.seat_no || null,
          examTime: appt?.exam_time || null,
          roomName: room?.name || room?.code || '—',
          status: appt?.status || 'pending',
          refundStatus: appt?.refund_status || null
        })

        // Cập nhật isCancelling dựa trên refund_status
        if (appt?.refund_status === 'pending' && appt?.status !== 'cancelled') {
          setIsCancelling(true)
        } else if (appt?.status === 'cancelled' || appt?.refund_status === 'not_required') {
          setIsCancelling(false)
        }
      } else {
        const raw = localStorage.getItem('lastBooking')
        if (raw) {
          const saved = JSON.parse(raw)
          setReceipt(saved)
        } else {
          setError('Không tìm thấy phiếu đặt lịch')
        }
      }
    } catch (e) {
      setError(e.response?.data?.message || 'Không tải được phiếu')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReceipt()
  }, [searchParams])

  // Load appointments for tabs
  const loadAppointments = async () => {
    setLoadingAppointments(true)
    try {
      const res = await api.get('/booking')
      const allAppointments = Array.isArray(res.data) ? res.data : []

      const now = Date.now()
      const processing = []
      const cancelled = []

      allAppointments.forEach((appt) => {
        if (appt.status === 'pending') return // Skip pending

        const slot = appt?.AppointmentSlot || {}
        const startAt = slot?.start_at ? new Date(slot.start_at) : null

        // Check if in cancellingIds or has refund_status = 'pending'
        const isProcessing = cancellingIds.includes(appt.id) ||
          (appt.refund_status === 'pending' && appt.status !== 'cancelled')

        // Map appointment data
        const apptData = {
          id: appt.id,
          appointmentId: appt.id,
          doctorName: slot?.Doctor?.Profile?.full_name || `Bác sĩ #${slot?.doctor_id || '—'}`,
          patientName: appt?.Patient?.Profile?.full_name || '—',
          date: startAt ? startAt.toISOString().split('T')[0] : '',
          time: startAt && slot?.end_at ?
            `${new Date(startAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - ${new Date(slot.end_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}` : '',
          status: appt.status,
          refundStatus: appt.refund_status,
          raw: appt
        }

        if (appt.status === 'cancelled') {
          cancelled.push(apptData)
        } else if (isProcessing) {
          processing.push(apptData)
        }
      })

      setAppointments({ processing, cancelled })

      // Clean up cancellingIds based on status
      setCancellingIds(prev => {
        return prev.filter(id => {
          const appt = allAppointments.find(a => a.id === id)
          if (!appt) return false
          // Remove if cancelled or refund_status is not_required
          if (appt.status === 'cancelled') return false
          if (appt.refund_status === 'not_required' && appt.status === 'confirmed') return false
          // Keep if refund_status is pending
          if (appt.refund_status === 'pending') return true
          return false
        })
      })
    } catch (e) {
      console.error('Error loading appointments:', e)
    } finally {
      setLoadingAppointments(false)
    }
  }

  useEffect(() => {
    if (selectedTab === 'processing' || selectedTab === 'cancelled') {
      loadAppointments()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTab, cancellingIds.length])

  // Polling để cập nhật appointments khi đang ở tab processing
  useEffect(() => {
    if (selectedTab !== 'processing' || cancellingIds.length === 0) return

    const interval = setInterval(() => {
      loadAppointments()
    }, 5000) // Poll mỗi 5 giây

    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTab, cancellingIds.length])

  // Polling để cập nhật status khi đang xử lý hủy
  useEffect(() => {
    if (!isCancelling || !receipt?.appointmentId) return

    const interval = setInterval(async () => {
      try {
        const res = await api.get(`/booking/${receipt.appointmentId}`)
        const appt = res.data
        if (appt?.status === 'cancelled' || appt?.refund_status === 'not_required') {
          setIsCancelling(false)
          setReceipt(prev => ({
            ...prev,
            status: appt?.status || prev.status,
            refundStatus: appt?.refund_status || null
          }))
          clearInterval(interval)
        } else if (appt?.refund_status !== 'pending') {
          setIsCancelling(false)
          setReceipt(prev => ({
            ...prev,
            status: appt?.status || prev.status,
            refundStatus: appt?.refund_status || null
          }))
        }
      } catch (e) {
        console.error('Error polling appointment status:', e)
      }
    }, 5000) // Poll mỗi 5 giây

    return () => clearInterval(interval)
  }, [isCancelling, receipt?.appointmentId])

  const handlePrint = () => {
    window.print()
  }

  const getStatusBadge = (status, refundStatus) => {
    // Nếu đang xử lý hủy, hiển thị "Đang xử lý"
    if (isCancelling || (refundStatus === 'pending' && status !== 'cancelled')) {
      return (
        <span className="px-4 py-2 text-sm font-bold rounded-full border-2 bg-orange-100 text-orange-800 border-orange-300">
          Đang xử lý
        </span>
      )
    }

    const statusMap = {
      'confirmed': { text: 'Đã xác nhận', class: 'bg-green-100 text-green-800 border-green-300' },
      'pending': { text: 'Đang chờ', class: 'bg-yellow-100 text-yellow-800 border-yellow-300' },
      'completed': { text: 'Hoàn thành', class: 'bg-blue-100 text-blue-800 border-blue-300' },
      'cancelled': { text: 'Đã hủy', class: 'bg-red-100 text-red-800 border-red-300' },
      'no_show': { text: 'Không đến', class: 'bg-gray-100 text-gray-800 border-gray-300' }
    }
    const statusInfo = statusMap[status] || { text: status, class: 'bg-gray-100 text-gray-800 border-gray-300' }
    return (
      <span className={`px-4 py-2 text-sm font-bold rounded-full border-2 ${statusInfo.class}`}>
        {statusInfo.text}
      </span>
    )
  }

  const handleCancel = () => {
    setCancelModal(true)
    setCancelReason('')
    setBankName('')
    setBankAccountName('')
    setBankAccountNumber('')
  }

  const submitCancel = async () => {
    if (!cancelReason.trim()) {
      alert('Vui lòng nhập lý do hủy.')
      return
    }
    if (!bankName.trim() || !bankAccountName.trim() || !bankAccountNumber.trim()) {
      alert('Vui lòng nhập đầy đủ thông tin ngân hàng.')
      return
    }

    setIsCancelling(true)
    setCancelModal(false)
    setCancelling(true)

    // Add to cancellingIds immediately
    setCancellingIds(prev => {
      if (prev.includes(receipt.appointmentId)) return prev
      return [...prev, receipt.appointmentId]
    })

    // Switch to processing tab
    setSelectedTab('processing')

    try {
      await api.post(`/booking/${receipt.appointmentId}/cancel`, {
        reason: cancelReason,
        refund_bank_name: bankName,
        refund_account_name: bankAccountName,
        refund_account_number: bankAccountNumber
      })
      alert('Đã gửi yêu cầu hủy, chờ nhân viên xử lý.')
      // Reload receipt và appointments
      await loadReceipt()
      await loadAppointments()
    } catch (error) {
      console.error('Cancel appointment error:', error?.response?.data || error)
      const message = error?.response?.data?.message || 'Không thể hủy lịch. Vui lòng thử lại.'

      // Hiển thị thông báo rõ ràng hơn
      if (message.includes('quầy tiếp nhận') || message.includes('deadline') || message.includes('24 giờ')) {
        alert('Không thể hủy lịch. Bạn chỉ có thể hủy lịch trước 24 giờ so với giờ khám. Vui lòng liên hệ quầy tiếp nhận để được hỗ trợ.')
      } else {
        alert(message)
      }

      setIsCancelling(false)
      // Remove from cancellingIds on error
      setCancellingIds(prev => prev.filter(id => id !== receipt.appointmentId))
    } finally {
      setCancelling(false)
    }
  }

  if (loading) return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <div className="text-gray-600 text-lg">Đang tải phiếu đặt lịch...</div>
      </div>
    </div>
  )

  if (error) return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="h-8 w-8 text-red-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2 text-center">Lỗi</h3>
          <p className="text-gray-600 text-center mb-6">{error}</p>
          <div className="text-center">
            <Link to="/booking/receipts" className="text-blue-600 hover:text-blue-800 font-semibold">
              ← Quay lại danh sách phiếu
            </Link>
          </div>
        </div>
      </div>
    </div>
  )

  if (!receipt) return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full mx-4 text-center">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <FileText className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Không có phiếu đặt lịch</h2>
          <p className="text-gray-600 mb-6">Không tìm thấy phiếu đặt lịch để hiển thị.</p>
          <Link to="/booking/receipts" className="inline-block px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold">
            Quay lại danh sách phiếu
          </Link>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 via-white to-purple-50 py-8 print:bg-white print:py-0">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header với tabs và nút in */}
        <div className="mb-6 print:hidden">
          <div className="flex justify-between items-center mb-4">
            <Link
              to="/booking/receipts"
              className="text-blue-600 hover:text-blue-800 flex items-center font-semibold transition-colors"
            >
              <ArrowLeft className="h-5 w-5 mr-2" />
              Quay lại danh sách
            </Link>
            {selectedTab === 'receipt' && (
              <button
                onClick={handlePrint}
                className="flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl transform hover:scale-105 font-semibold"
              >
                <Printer className="h-5 w-5 mr-2" />
                In phiếu
              </button>
            )}
          </div>

          {/* Tabs Navigation */}
          <div className="bg-white rounded-xl shadow-md border border-gray-200 p-1 flex gap-2">
            <button
              onClick={() => setSelectedTab('receipt')}
              className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-all ${selectedTab === 'receipt'
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-50'
                }`}
            >
              Phiếu khám bệnh
            </button>
            <button
              onClick={() => setSelectedTab('processing')}
              className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-all relative ${selectedTab === 'processing'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-50'
                }`}
            >
              Chờ xử lý
              {cancellingIds.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {cancellingIds.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setSelectedTab('cancelled')}
              className={`flex-1 px-4 py-3 rounded-lg font-semibold transition-all ${selectedTab === 'cancelled'
                ? 'bg-gradient-to-r from-red-600 to-pink-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-50'
                }`}
            >
              Lịch đã hủy
            </button>
          </div>
        </div>

        {/* Content based on selected tab */}
        {selectedTab === 'receipt' && receipt && (
          <>
            {/* WEB VIEW (Hidden on print) */}
            <div className="bg-white rounded-3xl shadow-2xl border-2 border-gray-100 overflow-hidden print:hidden">
              {/* Header với logo và tiêu đề */}
              <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white p-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>

                <div className="relative z-10 flex items-center justify-between">
                  <div>
                    <h1 className="text-4xl font-bold mb-2">Medbooking</h1>
                    <p className="text-blue-100 text-lg">Hệ thống đặt lịch khám bệnh trực tuyến</p>
                  </div>
                  <CheckCircle className="h-20 w-20 text-blue-200" />
                </div>
              </div>

              {/* Nội dung phiếu Web */}
              <div className="p-8">
                <div className="mb-8 pb-6 border-b-2 border-gray-200">
                  <h2 className="text-3xl font-bold text-gray-900 mb-3">Phiếu đặt lịch khám bệnh</h2>
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <p className="text-gray-600 text-lg">
                      Mã phiếu: <span className="font-bold text-gray-900 text-xl">#{receipt.appointmentId}</span>
                    </p>
                    <div>
                      {getStatusBadge(receipt.status, receipt.refundStatus)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  {/* Thông tin bệnh nhân */}
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 border-2 border-blue-200 shadow-md">
                    <h3 className="text-xl font-bold text-gray-900 mb-5 flex items-center">
                      <div className="bg-blue-600 p-2 rounded-xl mr-3">
                        <User className="h-6 w-6 text-white" />
                      </div>
                      Thông tin bệnh nhân
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm font-semibold text-gray-600 mb-1">Họ và tên</p>
                        <p className="font-bold text-gray-900 text-lg">{receipt.patientName}</p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-600 mb-1">Số điện thoại</p>
                        <p className="font-bold text-gray-900 text-lg">{receipt.patientPhone}</p>
                      </div>
                    </div>
                  </div>

                  {/* Thông tin bác sĩ */}
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-6 border-2 border-purple-200 shadow-md">
                    <h3 className="text-xl font-bold text-gray-900 mb-5 flex items-center">
                      <div className="bg-purple-600 p-2 rounded-xl mr-3">
                        <User className="h-6 w-6 text-white" />
                      </div>
                      Thông tin bác sĩ
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm font-semibold text-gray-600 mb-1">Bác sĩ</p>
                        <p className="font-bold text-gray-900 text-lg">{receipt.doctorName}</p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-600 mb-1">Mã bác sĩ</p>
                        <p className="font-bold text-gray-900 text-lg">#{receipt.doctorId}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Thông tin lịch hẹn */}
                <div className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-2xl p-6 mb-8 border-2 border-indigo-200 shadow-md">
                  <h3 className="text-xl font-bold text-gray-900 mb-5 flex items-center">
                    <div className="bg-indigo-600 p-2 rounded-xl mr-3">
                      <Calendar className="h-6 w-6 text-white" />
                    </div>
                    Thông tin lịch hẹn
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="bg-white rounded-xl p-4 border border-gray-200">
                      <p className="text-sm font-semibold text-gray-600 mb-2">Ngày khám</p>
                      <p className="font-bold text-gray-900 text-lg">
                        {receipt.date ? new Date(receipt.date).toLocaleDateString('vi-VN', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        }) : '—'}
                      </p>
                    </div>
                    <div className="bg-white rounded-xl p-4 border border-gray-200">
                      <p className="text-sm font-semibold text-gray-600 mb-2">Khung giờ</p>
                      <p className="font-bold text-gray-900 text-lg flex items-center">
                        <Clock className="h-5 w-5 mr-2 text-indigo-600" />
                        {receipt.time || '—'}
                      </p>
                    </div>
                    {receipt.orderNo && (
                      <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border-2 border-green-300">
                        <p className="text-sm font-semibold text-gray-600 mb-2">Số thứ tự</p>
                        <p className="font-bold text-green-700 text-3xl">#{receipt.orderNo}</p>
                      </div>
                    )}
                    {receipt.examTime && (
                      <div className="bg-white rounded-xl p-4 border border-gray-200">
                        <p className="text-sm font-semibold text-gray-600 mb-2">Giờ khám dự kiến</p>
                        <p className="font-bold text-gray-900 text-lg">
                          {new Date(receipt.examTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    )}
                    <div className="bg-white rounded-xl p-4 border border-gray-200">
                      <p className="text-sm font-semibold text-gray-600 mb-2">Phòng khám</p>
                      <p className="font-bold text-gray-900 flex items-center">
                        <MapPin className="h-5 w-5 mr-2 text-indigo-600" />
                        {receipt.roomName}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Thông tin thanh toán */}
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl p-6 mb-8 border-2 border-gray-200 shadow-md">
                  <h3 className="text-xl font-bold text-gray-900 mb-5 flex items-center">
                    <div className="bg-gray-700 p-2 rounded-xl mr-3">
                      <CreditCard className="h-6 w-6 text-white" />
                    </div>
                    Thông tin thanh toán
                  </h3>
                  <div className="space-y-3 bg-white rounded-xl p-5 border border-gray-200">
                    <div className="flex justify-between items-center py-2 border-b border-gray-200">
                      <span className="text-gray-600 font-medium">Phương thức thanh toán:</span>
                      <span className="font-bold text-gray-900 text-lg">{receipt.method}</span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-gray-600 font-medium">Thời điểm đặt lịch:</span>
                      <span className="font-bold text-gray-900">
                        {new Date(receipt.createdAt).toLocaleString('vi-VN')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Lưu ý */}
                <div className="bg-gradient-to-r from-yellow-50 to-amber-50 border-2 border-yellow-300 rounded-2xl p-5 shadow-md mb-6">
                  <p className="text-sm text-yellow-900 font-medium leading-relaxed">
                    <strong className="text-base">📌 Lưu ý:</strong> Vui lòng đến đúng giờ hẹn. Nếu có thay đổi, vui lòng liên hệ bệnh viện trước ít nhất 24 giờ.
                  </p>
                </div>

                {/* Nút hủy lịch */}
                {receipt.status === 'confirmed' && !isCancelling && receipt.refundStatus !== 'pending' && (
                  <div className="border-t-2 border-gray-200 pt-6">
                    <button
                      onClick={handleCancel}
                      disabled={cancelling}
                      className="w-full flex items-center justify-center px-6 py-4 bg-red-50 border-2 border-red-300 text-red-700 rounded-xl hover:bg-red-100 transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <XCircle className="h-5 w-5 mr-2" />
                      {cancelling ? 'Đang xử lý...' : 'Hủy lịch'}
                    </button>
                  </div>
                )}
              </div>

              {/* Footer Web */}
              <div className="bg-gradient-to-r from-gray-100 to-gray-200 px-8 py-6 text-center border-t-2 border-gray-300">
                <p className="text-gray-700 font-semibold mb-2">Cảm ơn bạn đã sử dụng dịch vụ của chúng tôi!</p>
                <p className="text-sm text-gray-600">Hotline: 1900-xxxx | Email: support@medbooking.com</p>
              </div>
            </div>

            {/* PRINT VIEW (Medical Form Style) - Only visible when printing */}
            <div id="print-receipt" className="hidden print:block bg-white p-12 max-w-[210mm] mx-auto text-black">
              {/* 1. Header: Department Info & Title */}
              <div className="flex justify-between items-start mb-6">
                {/* Left: Hospital Info */}
                <div className="text-center w-1/2">
                  <p className="uppercase text-sm font-semibold">TỈNH ĐÀ NẴNG</p>
                  <p className="uppercase text-sm font-bold">BỆNH VIỆN MEDBOOKING</p>
                  <p className="text-xs mt-1">-----------------</p>
                </div>
                {/* Right: Record Info */}
                <div className="text-right w-1/2 text-sm pr-4">
                  <p>Mã phiếu: <strong>#{receipt.appointmentId}</strong></p>
                  {receipt.orderNo && <p>Số thứ tự: <strong>{receipt.orderNo}</strong></p>}
                </div>
              </div>

              {/* Title */}
              <div className="text-center mb-8">
                <h1 className="text-2xl font-bold uppercase mb-2">PHIẾU HẸN KHÁM BỆNH</h1>
                <p className="italic text-sm">(Dành cho bệnh nhân đặt lịch trực tuyến)</p>
              </div>

              {/* 2. Patient Information */}
              <div className="mb-6">
                <h2 className="text-lg font-bold border-b border-black mb-3 pb-1 uppercase">I. Thông tin hành chính</h2>
                <div className="grid grid-cols-2 gap-y-3 text-base leading-relaxed">
                  <div className="col-span-2">
                    <span className="font-semibold w-32 inline-block">Họ và tên:</span>
                    <span className="uppercase font-bold text-lg">{receipt.patientName}</span>
                  </div>
                  <div>
                    <span className="font-semibold w-32 inline-block">Mã bệnh nhân:</span>
                    <span>#{receipt.patientId || '---'}</span>
                  </div>
                  <div>
                    <span className="font-semibold w-32 inline-block">Số điện thoại:</span>
                    <span>{receipt.patientPhone}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="font-semibold w-32 inline-block">Địa chỉ:</span>
                    <span>{receipt.address || '.......................................................................'}</span>
                  </div>
                </div>
              </div>

              {/* 3. Appointment Details */}
              <div className="mb-6">
                <h2 className="text-lg font-bold border-b border-black mb-3 pb-1 uppercase">II. Thông tin lịch hẹn</h2>
                <div className="text-base leading-relaxed space-y-3">
                  <div className="flex">
                    <span className="font-semibold w-40">Ngày khám:</span>
                    <span className="font-bold">    {receipt.date ? new Date(receipt.date).toLocaleDateString('vi-VN') : '...'}</span>
                  </div>
                  <div className="flex">
                    <span className="font-semibold w-40">Giờ hẹn:</span>
                    <span className="font-bold">{receipt.time || '...'}</span>
                  </div>
                  <div className="flex">
                    <span className="font-semibold w-40">Phòng khám:</span>
                    <span>{receipt.roomName}</span>
                  </div>
                  <div className="flex">
                    <span className="font-semibold w-40">Bác sĩ khám:</span>
                    <span>{receipt.doctorName}</span>
                  </div>
                  <div className="flex">
                    <span className="font-semibold w-40">Lý do khám:</span>
                    <span>{receipt.method}</span>
                  </div>
                  {receipt.orderNo && (
                    <div className="flex mt-2 p-2 border border-black inline-block rounded">
                      <span className="font-bold text-xl mr-2">SỐ THỨ TỰ:</span>
                      <span className="font-bold text-2xl">{receipt.orderNo}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. Footer & Signature */}
              <div className="mt-12 flex justify-between text-center">
                <div className="w-1/2">
                  {/* Empty for now, maybe reception signature */}
                </div>
                <div className="w-1/2">
                  <p className="italic mb-2">Đà Nẵng, ngày {new Date().getDate()} tháng {new Date().getMonth() + 1} năm {new Date().getFullYear()}</p>
                  <p className="font-bold uppercase mb-16">Người Lập Phiếu</p>
                  <p className="font-semibold">{receipt.doctorName !== '—' ? 'Nhân viên hệ thống' : 'Người tiếp đón'}</p>
                </div>
              </div>

              <div className="mt-12 pt-4 border-t border-dashed border-gray-400 text-center italic text-sm">
                * Vui lòng mang theo phiếu này khi đến khám để được tiếp đón nhanh chóng.
              </div>
            </div>
          </>
        )}

        {/* Processing Tab */}
        {selectedTab === 'processing' && (
          <div className="bg-white rounded-3xl shadow-2xl border-2 border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-amber-50">
              <h2 className="text-2xl font-bold text-gray-900">Chờ xử lý</h2>
              <p className="text-gray-600 mt-1">Danh sách các lịch hẹn đang chờ nhân viên xử lý hủy</p>
            </div>
            <div className="p-6">
              {loadingAppointments ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Đang tải...</p>
                </div>
              ) : appointments.processing.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600 text-lg">Chưa có đơn nào đang xử lý</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {appointments.processing.map((appt) => (
                    <div
                      key={appt.id}
                      className="border-2 border-orange-200 rounded-xl p-5 hover:shadow-lg transition-shadow cursor-pointer bg-orange-50"
                      onClick={() => navigate(`/booking/receipt?id=${appt.appointmentId}`)}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="font-bold text-gray-900">Mã phiếu: #{appt.appointmentId}</p>
                          <p className="text-gray-600">{appt.patientName}</p>
                        </div>
                        <span className="px-4 py-2 text-sm font-bold rounded-full border-2 bg-orange-100 text-orange-800 border-orange-300">
                          Đang xử lý
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">Bác sĩ:</p>
                          <p className="font-semibold">{appt.doctorName}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Ngày khám:</p>
                          <p className="font-semibold">
                            {appt.date ? new Date(appt.date).toLocaleDateString('vi-VN') : '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-600">Khung giờ:</p>
                          <p className="font-semibold">{appt.time || '—'}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Cancelled Tab */}
        {selectedTab === 'cancelled' && (
          <div className="bg-white rounded-3xl shadow-2xl border-2 border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-red-50 to-pink-50">
              <h2 className="text-2xl font-bold text-gray-900">Lịch đã hủy</h2>
              <p className="text-gray-600 mt-1">Danh sách các lịch hẹn đã được hủy</p>
            </div>
            <div className="p-6">
              {loadingAppointments ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Đang tải...</p>
                </div>
              ) : appointments.cancelled.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600 text-lg">Chưa có lịch nào đã hủy</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {appointments.cancelled.map((appt) => (
                    <div
                      key={appt.id}
                      className="border-2 border-red-200 rounded-xl p-5 hover:shadow-lg transition-shadow cursor-pointer bg-red-50"
                      onClick={() => navigate(`/booking/receipt?id=${appt.appointmentId}`)}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <p className="font-bold text-gray-900">Mã phiếu: #{appt.appointmentId}</p>
                          <p className="text-gray-600">{appt.patientName}</p>
                        </div>
                        <span className="px-4 py-2 text-sm font-bold rounded-full border-2 bg-red-100 text-red-800 border-red-300">
                          Đã hủy
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">Bác sĩ:</p>
                          <p className="font-semibold">{appt.doctorName}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">Ngày khám:</p>
                          <p className="font-semibold">
                            {appt.date ? new Date(appt.date).toLocaleDateString('vi-VN') : '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-600">Khung giờ:</p>
                          <p className="font-semibold">{appt.time || '—'}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Cancel Modal */}
      {cancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-gray-900">Hủy lịch khám</h3>
                <button
                  onClick={() => setCancelModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Lý do hủy
                </label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Nhập lý do hủy"
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none resize-none"
                  rows={4}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Ngân hàng
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Tên ngân hàng"
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Tên chủ tài khoản (trùng tên bệnh nhân)
                </label>
                <input
                  type="text"
                  value={bankAccountName}
                  onChange={(e) => setBankAccountName(e.target.value)}
                  placeholder="Tên chủ tài khoản"
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Số tài khoản
                </label>
                <input
                  type="text"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  placeholder="Số tài khoản"
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
                />
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex gap-3">
              <button
                onClick={() => setCancelModal(false)}
                className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-semibold"
              >
                Đóng
              </button>
              <button
                onClick={submitCancel}
                disabled={cancelling}
                className="flex-1 px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {cancelling ? 'Đang gửi...' : 'Gửi yêu cầu'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print styles */}
      <style>{`
        @media print {
          /* 1. HIDE EVERYTHING */
          body * {
            visibility: hidden !important;
          }

          /* 2. Explicitly remove problematic fixed elements to be sure */
          nav, footer, header, .fixed, .sticky, [class*="fixed"], [class*="sticky"] {
             display: none !important;
          }
          
          /* 3. SHOW PRINT RECEIPT */
          #print-receipt, #print-receipt * {
            visibility: visible !important;
            display: block; /* Restore display if hidden by above rules */
          }
          
          /* Special case: If elements inside print-receipt use flex/grid, restore them */
          #print-receipt .flex { display: flex !important; }
          #print-receipt .grid { display: grid !important; }
          #print-receipt .hidden { display: none !important; } /* Keep hidden things hidden */

          /* 4. POSITIONING */
          #print-receipt {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 20px !important;
            background: white !important;
            z-index: 2147483647 !important; /* Max Z-Index */
            font-family: 'Times New Roman', Times, serif !important;
            overflow: visible !important;
          }

          /* 5. PAGE SETUP */
          @page {
            margin: 0;
            size: auto;
          }

          body {
            background: white !important;
            overflow: visible !important;
          }
        }
      `}</style>
    </div>
  )
}

export default BookingReceipt
