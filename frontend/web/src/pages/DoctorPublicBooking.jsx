import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { Calendar, Clock, ChevronLeft, ChevronRight, CreditCard, Shield, X, CheckCircle, AlertCircle } from 'lucide-react'

const pad = (n) => (n < 10 ? `0${n}` : `${n}`)

// Helper function to convert Date to ISO string without timezone issues
const dateToISOString = (date) => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  return `${year}-${pad(month)}-${pad(day)}`
}

// Helper function to format date from ISO string without timezone issues
const formatDateFromISO = (isoString) => {
  if (!isoString) return 'N/A'
  const [year, month, day] = isoString.split('-').map(Number)
  const date = new Date(year, month - 1, day) // Create date in local timezone
  const dayNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
  const monthNames = ['tháng 1', 'tháng 2', 'tháng 3', 'tháng 4', 'tháng 5', 'tháng 6', 
                      'tháng 7', 'tháng 8', 'tháng 9', 'tháng 10', 'tháng 11', 'tháng 12']
  return `${dayNames[date.getDay()]}, ${day} ${monthNames[month - 1]}, ${year}`
}

const getMonday = (d) => { 
  const date = new Date(d)
  const day = date.getDay()
  const diff = (day === 0 ? -6 : 1 - day)
  date.setDate(date.getDate() + diff)
  date.setHours(0, 0, 0, 0)
  return date 
}

const datesFromMonday = (baseMonday, days = 7) => { 
  const base = new Date(baseMonday)
  const out = []
  for (let i = 0; i < days; i++) { 
    const d = new Date(base)
    d.setDate(base.getDate() + i)
    const year = d.getFullYear()
    const month = d.getMonth() + 1
    const day = d.getDate()
    const dow = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()]
    // Create ISO string directly from local date components to avoid timezone issues
    const iso = `${year}-${pad(month)}-${pad(day)}`
    out.push({ 
      iso: iso, 
      label: `${dow} (${pad(day)}/${pad(month)}/${year})`,
      date: d
    }) 
  } 
  return out 
}

const DoctorPublicBooking = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [monday, setMonday] = useState(getMonday(new Date()))
  const [dates, setDates] = useState(datesFromMonday(getMonday(new Date()), 7))
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [showPayment, setShowPayment] = useState(false)
  const [booking, setBooking] = useState(false)
  const [sepayPayment, setSepayPayment] = useState(null)
  const [checkingPayment, setCheckingPayment] = useState(false)
  const [paymentConfirmed, setPaymentConfirmed] = useState(false)

  useEffect(() => {
    const load = async () => {
      const token = localStorage.getItem('token')
      if (!user || !token) {
        const target = `/doctors/${id}/schedule`
        navigate(`/login?redirect=${encodeURIComponent(target)}`)
        return
      }

      setLoading(true)
      try {
        const monIso = dateToISOString(monday)
        const sun = new Date(monday)
        sun.setDate(sun.getDate() + 6)
        const sunIso = dateToISOString(sun)
        const res = await api.get(`/doctor-schedules/public/doctors/${id}/slots`, { 
          params: { fromDate: monIso, toDate: sunIso } 
        })
        setSlots(Array.isArray(res.data) ? res.data : [])
        setDates(datesFromMonday(monday, 7))
      } catch (e) { 
        setError(e.response?.data?.message || 'Không thể tải lịch khám') 
      } finally { 
        setLoading(false) 
      }
    }
    load()
  }, [id, monday, navigate, user])

  const weekLabel = (() => { 
    const dows = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
    const mon = new Date(monday)
    const sun = new Date(monday)
    sun.setDate(sun.getDate() + 6)
    return `${dows[mon.getDay()]} (${pad(mon.getDate())}/${pad(mon.getMonth() + 1)}/${mon.getFullYear()}) - ${dows[sun.getDay()]} (${pad(sun.getDate())}/${pad(sun.getMonth() + 1)}/${sun.getFullYear()})` 
  })()

  const slotsByDate = useMemo(() => {
    const map = {}
    for (const s of slots) {
      const d = new Date(s.start_at)
      // Use local date components to avoid timezone issues
      const iso = dateToISOString(d)
      const start = `${pad(d.getHours())}:${pad(d.getMinutes())}`
      const de = new Date(s.end_at)
      const end = `${pad(de.getHours())}:${pad(de.getMinutes())}`
      map[iso] = map[iso] || []
      map[iso].push({ 
        id: s.id, 
        start, 
        end,
        start_at: s.start_at,
        end_at: s.end_at,
        status: s.status
      })
    }
    for (const k in map) map[k].sort((a, b) => a.start.localeCompare(b.start))
    return map
  }, [slots])

  // Check if slot is in the past
  const isSlotPast = (slotStartAt) => {
    if (!slotStartAt) return false
    const slotTime = new Date(slotStartAt)
    const now = new Date()
    return slotTime < now
  }

  // Check if slot is today and time has passed
  const isSlotTimePassed = (slotStartAt, dateIso) => {
    if (!slotStartAt) return false
    const slotTime = new Date(slotStartAt)
    const now = new Date()
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const slotDate = new Date(dateIso)
    slotDate.setHours(0, 0, 0, 0)
    
    // If slot is today and time has passed
    if (slotDate.getTime() === today.getTime() && slotTime < now) {
      return true
    }
    
    // If slot is in the past
    if (slotDate < today) {
      return true
    }
    
    return false
  }

  const goToPreviousWeek = () => {
    const prevMonday = new Date(monday)
    prevMonday.setDate(prevMonday.getDate() - 7)
    setMonday(prevMonday)
  }

  const goToNextWeek = () => {
    const nextMonday = new Date(monday)
    nextMonday.setDate(nextMonday.getDate() + 7)
    setMonday(nextMonday)
  }

  const goToCurrentWeek = () => {
    setMonday(getMonday(new Date()))
  }

  const checkSepayStatus = useCallback(async ({ silent = false, skipLoader = false } = {}) => {
    if (!sepayPayment?.appointmentId) return
    try {
      if (!skipLoader) setCheckingPayment(true)
      const res = await api.get(`/booking/${sepayPayment.appointmentId}`)
      const status = res.data?.status
      if (status === 'confirmed') {
        setPaymentConfirmed(true)
        localStorage.setItem('lastBooking', JSON.stringify({ appointmentId: sepayPayment.appointmentId, method: 'SEPAY' }))
        window.location.href = `/booking/receipt?aid=${sepayPayment.appointmentId}`
        return
      }
      if (!silent) {
        alert('Thanh toán chưa được ghi nhận. Vui lòng thử lại sau ít phút.')
      }
    } catch (e) {
      if (!silent) {
        const msg = e.response?.data?.message || e.message || 'Không kiểm tra được trạng thái thanh toán'
        alert(msg)
      }
    } finally {
      if (!skipLoader) setCheckingPayment(false)
    }
  }, [sepayPayment])

  useEffect(() => {
    if (!sepayPayment?.appointmentId || paymentConfirmed) return
    const interval = setInterval(() => {
      checkSepayStatus({ silent: true, skipLoader: true })
    }, 5000)

    checkSepayStatus({ silent: true, skipLoader: true })

    return () => clearInterval(interval)
  }, [sepayPayment?.appointmentId, paymentConfirmed, checkSepayStatus])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Đang tải lịch khám...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Lỗi</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={() => navigate('/doctors')}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Quay lại danh sách bác sĩ
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 via-white to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl p-6 border border-white/50">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center mb-2">
                  <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-xl mr-3">
                    <Calendar className="h-6 w-6 text-white" />
                  </div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    Đặt lịch khám
                  </h1>
                </div>
                <p className="text-gray-600 flex items-center mt-2">
                  <Clock className="h-4 w-4 mr-2" />
                  {weekLabel}
                </p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={goToPreviousWeek}
                  className="px-4 py-2 bg-white border-2 border-gray-200 rounded-xl hover:bg-gray-50 transition-all font-semibold flex items-center"
                >
                  <ChevronLeft className="h-5 w-5 mr-1" />
                  Tuần trước
                </button>
                <button
                  onClick={goToCurrentWeek}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all font-semibold shadow-lg"
                >
                  Tuần này
                </button>
                <button
                  onClick={goToNextWeek}
                  className="px-4 py-2 bg-white border-2 border-gray-200 rounded-xl hover:bg-gray-50 transition-all font-semibold flex items-center"
                >
                  Tuần sau
                  <ChevronRight className="h-5 w-5 ml-1" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Schedule Table */}
        <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border border-white/50">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gradient-to-r from-blue-600 to-purple-600">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-bold text-white sticky left-0 bg-gradient-to-r from-blue-600 to-purple-600 z-10">
                    Giờ
                  </th>
                  {dates.map(d => (
                    <th key={d.iso} className="px-6 py-4 text-center text-sm font-bold text-white min-w-[140px]">
                      {d.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {Array.from(new Set(slots.map(s => { 
                  const d = new Date(s.start_at)
                  const end = new Date(s.end_at)
                  return `${pad(d.getHours())}:${pad(d.getMinutes())}-${pad(end.getHours())}:${pad(end.getMinutes())}` 
                }))).sort().map((range, idx) => (
                  <tr key={idx} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-bold text-gray-800 sticky left-0 bg-white z-10 border-r border-gray-200">
                      {range.replace('-', ' - ')}
                    </td>
                    {dates.map(col => {
                      const items = (slotsByDate[col.iso] || []).filter(s => `${s.start}-${s.end}` === range)
                      const has = items.length > 0
                      const slot = has ? items[0] : null
                      const isPast = slot ? isSlotTimePassed(slot.start_at, col.iso) : false
                      const isClosed = slot?.status === 'closed' || slot?.status === 'blocked'
                      
                      return (
                        <td key={`${col.iso}-${idx}`} className="px-3 py-3 text-center">
                          {has ? (
                            isPast || isClosed ? (
                              <div className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-gray-100 text-gray-500 border-2 border-gray-200 cursor-not-allowed flex items-center justify-center">
                                <X className="h-4 w-4 mr-1" />
                                {isPast ? 'Đã qua giờ' : 'Đã đóng'}
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setSelectedSlot({ date: col.iso, range, id: slot.id })
                                  setSepayPayment(null)
                                  setPaymentConfirmed(false)
                                  setShowPayment(true)
                                }}
                                className="w-full px-3 py-2.5 rounded-xl text-sm font-bold bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 transition-all shadow-md hover:shadow-lg transform hover:scale-105"
                              >
                                Đặt lịch
                              </button>
                            )
                          ) : (
                            <div className="w-full px-3 py-2 rounded-xl text-xs bg-gray-50 text-gray-400 border-2 border-gray-100">
                              -
                            </div>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!slots.length && (
            <div className="p-8 text-center">
              <Calendar className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 text-lg font-medium">Chưa có lịch trống trong tuần này</p>
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      {showPayment && selectedSlot && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border-2 border-gray-100">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <CreditCard className="h-6 w-6 mr-2" />
                  <h3 className="text-xl font-bold">Chọn phương thức thanh toán</h3>
                </div>
                <button
                  onClick={() => {
                    setShowPayment(false)
                    setSepayPayment(null)
                    setPaymentConfirmed(false)
                  }}
                  className="text-white/80 hover:text-white transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>
            
            <div className="p-6">
              <div className="mb-6 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-4 border-2 border-blue-100">
                <p className="text-sm text-gray-600 mb-1">Thời gian đã chọn:</p>
                <p className="font-bold text-gray-900">{selectedSlot.date ? formatDateFromISO(selectedSlot.date) : 'N/A'}</p>
                <p className="font-semibold text-blue-600">{selectedSlot.range}</p>
              </div>

              <div className="space-y-3">
                {/* BHYT */}
                <button
                  onClick={async () => {
                    if (booking) return
                    try {
                      setBooking(true)
                      setSepayPayment(null)
                      setPaymentConfirmed(false)
                      localStorage.removeItem('lastBooking')
                      const res = await api.post('/booking/quick/insurance', { slot_id: selectedSlot.id })
                      const appointment = res.data?.appointment
                      if (!appointment?.id) throw new Error('Không nhận được mã phiếu đặt')
                      localStorage.setItem('lastBooking', JSON.stringify({ appointmentId: appointment.id, method: 'BHYT' }))
                      window.location.href = `/booking/receipt?aid=${appointment.id}`
                    } catch (e) {
                      const msg = e.response?.data?.message || e.message || 'Đặt lịch thất bại'
                      if (e.response?.status === 400 && msg.toLowerCase().includes('hồ sơ')) {
                        alert(msg)
                        navigate('/profile')
                      } else {
                        alert(msg)
                      }
                    } finally {
                      setBooking(false)
                    }
                  }}
                  disabled={booking}
                  className="w-full px-4 py-4 border-2 border-blue-200 rounded-xl hover:bg-blue-50 transition-all font-semibold flex items-center justify-center group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Shield className="h-5 w-5 mr-2 text-blue-600 group-hover:scale-110 transition-transform" />
                  {booking ? 'Đang đặt...' : 'BHYT (Bảo hiểm y tế)'}
                </button>

                {/* Thanh toán ngân hàng - Sepay */}
                <button
                  onClick={async () => {
                    if (booking) return
                    try {
                      setBooking(true)
                      setSepayPayment(null)
                      setPaymentConfirmed(false)
                      const res = await api.post('/booking/sepay', { slot_id: selectedSlot.id })
                      const payment = res.data?.payment
                      const appointment = res.data?.appointment
                      if (!payment || !appointment?.id) {
                        throw new Error('Không tạo được mã thanh toán')
                      }
                      setSepayPayment({
                        appointmentId: appointment.id,
                        qrCode: payment.qr_data_url || payment.qr_code,
                        amount: payment.amount || res.data?.invoice?.total_amount,
                        accountNumber: payment.account_number,
                        accountName: payment.account_name,
                        invoiceCode: res.data?.invoice?.code || payment.content
                      })
                    } catch (e) {
                      const msg = e.response?.data?.message || e.message || 'Không tạo được thanh toán Sepay'
                      alert(msg)
                    } finally {
                      setBooking(false)
                    }
                  }}
                  disabled={booking}
                  className="w-full px-4 py-4 border-2 border-emerald-200 rounded-xl hover:bg-emerald-50 transition-all font-semibold flex items-center justify-center group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CreditCard className="h-5 w-5 mr-2 text-emerald-600 group-hover:scale-110 transition-transform" />
                  {booking ? 'Đang tạo mã thanh toán...' : 'Thanh toán ngân hàng (QR Sepay - 100.000 đ)'}
                </button>
              </div>

              {sepayPayment && (
                <div className="mt-6 border-t pt-4">
                  {paymentConfirmed ? (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-center">
                      <CheckCircle className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
                      <p className="font-semibold text-emerald-700">Đã nhận thanh toán - đang mở phiếu hẹn...</p>
                    </div>
                  ) : (
                    <>
                      <h4 className="text-sm font-bold text-gray-900 mb-3 flex items-center justify-center">
                        <CreditCard className="h-4 w-4 mr-2 text-emerald-600" />
                        Quét QR để thanh toán
                      </h4>
                      <div className="flex flex-col items-center gap-3">
                        {sepayPayment.qrCode && (
                          <img
                            src={sepayPayment.qrCode}
                            alt="Sepay QR"
                            className="w-48 h-48 object-contain border rounded-xl bg-white"
                          />
                        )}
                        <div className="text-sm text-gray-700 text-center">
                          <div>
                            Số tiền:{' '}
                            <span className="font-semibold">
                              {new Intl.NumberFormat('vi-VN').format(sepayPayment.amount || 100000)} đ
                            </span>
                          </div>
                          {sepayPayment.accountNumber && (
                            <div>
                              STK: <span className="font-mono font-semibold">{sepayPayment.accountNumber}</span>
                            </div>
                          )}
                          {sepayPayment.accountName && (
                            <div>
                              Chủ tài khoản: <span className="font-semibold">{sepayPayment.accountName}</span>
                            </div>
                          )}
                          {sepayPayment.invoiceCode && (
                            <div>
                              Nội dung: <span className="font-mono">{sepayPayment.invoiceCode}</span>
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 text-center">
                          Hệ thống tự động kiểm tra thanh toán mỗi 5 giây. Khi nhận được tiền, chúng tôi sẽ tự động mở phiếu hẹn.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DoctorPublicBooking
