import React, { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Eye, Calendar, User, Clock, MapPin, CreditCard, FileText, AlertCircle, CheckCircle, XCircle, Loader, ChevronLeft, ChevronRight, Heart, FlaskConical, Stethoscope } from 'lucide-react'
import api from '../services/api'

const BookingReceipts = () => {
  const [selectedTab, setSelectedTab] = useState('appointments') // 'appointments', 'health', 'lab'
  const [appointments, setAppointments] = useState([])
  const [packageBookings, setPackageBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 9 // 3x3 grid

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [appointmentsRes, packagesRes] = await Promise.all([
          api.get('/booking'),
          api.get('/booking/package')
        ])
        setAppointments(Array.isArray(appointmentsRes.data) ? appointmentsRes.data : [])
        setPackageBookings(Array.isArray(packagesRes.data) ? packagesRes.data : [])
      } catch (e) {
        setError(e.response?.data?.message || 'Không tải được danh sách phiếu')
      } finally { 
        setLoading(false) 
      }
    }
    load()
  }, [])

  // Filter items based on selected tab
  const items = useMemo(() => {
    if (selectedTab === 'appointments') {
      return appointments
    } else if (selectedTab === 'health') {
      return packageBookings.filter(pkg => pkg.package_type === 'health')
    } else if (selectedTab === 'lab') {
      return packageBookings.filter(pkg => pkg.package_type === 'lab')
    }
    return []
  }, [selectedTab, appointments, packageBookings])

  // Reset to page 1 when tab changes
  useEffect(() => {
    setCurrentPage(1)
  }, [selectedTab])

  const fmtDate = (d) => new Date(d).toLocaleDateString('vi-VN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
  const fmtTime = (d) => new Date(d).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  const fmtShortDate = (d) => new Date(d).toLocaleDateString('vi-VN')

  // Pagination
  const totalPages = Math.ceil(items.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedItems = items.slice(startIndex, endIndex)

  const getStatusBadge = (status) => {
    const statusMap = {
      'confirmed': { 
        text: 'Đã xác nhận', 
        class: 'bg-green-100 text-green-800 border-green-200',
        icon: CheckCircle,
        iconColor: 'text-green-600'
      },
      'pending': { 
        text: 'Đang chờ', 
        class: 'bg-yellow-100 text-yellow-800 border-yellow-200',
        icon: Loader,
        iconColor: 'text-yellow-600'
      },
      'completed': { 
        text: 'Hoàn thành', 
        class: 'bg-blue-100 text-blue-800 border-blue-200',
        icon: CheckCircle,
        iconColor: 'text-blue-600'
      },
      'cancelled': { 
        text: 'Đã hủy', 
        class: 'bg-red-100 text-red-800 border-red-200',
        icon: XCircle,
        iconColor: 'text-red-600'
      },
      'no_show': { 
        text: 'Không đến', 
        class: 'bg-gray-100 text-gray-800 border-gray-200',
        icon: XCircle,
        iconColor: 'text-gray-600'
      }
    }
    const statusInfo = statusMap[status] || { 
      text: status, 
      class: 'bg-gray-100 text-gray-800 border-gray-200',
      icon: AlertCircle,
      iconColor: 'text-gray-600'
    }
    const Icon = statusInfo.icon
    return (
      <span className={`inline-flex items-center px-3 py-1.5 text-xs font-bold rounded-full border-2 ${statusInfo.class}`}>
        <Icon className={`h-3 w-3 mr-1.5 ${statusInfo.iconColor} ${status === 'pending' ? 'animate-spin' : ''}`} />
        {statusInfo.text}
      </span>
    )
  }

  // Skeleton Loading
  const SkeletonCard = () => (
    <div className="bg-white rounded-2xl shadow-lg p-6 border-2 border-gray-100 animate-pulse">
      <div className="h-6 bg-gray-200 rounded mb-4 w-1/3"></div>
      <div className="space-y-3">
        <div className="h-4 bg-gray-200 rounded w-2/3"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
      </div>
      <div className="mt-4 h-10 bg-gray-200 rounded"></div>
    </div>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <div className="h-10 bg-gray-200 rounded w-64 mb-4 animate-pulse"></div>
            <div className="h-5 bg-gray-200 rounded w-96 animate-pulse"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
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
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Thử lại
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
        <div className="mb-10">
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl p-8 border border-white/50">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center mb-3">
                  <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-3 rounded-2xl mr-4 shadow-lg">
                    <FileText className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                      Phiếu đặt lịch
                    </h1>
                    <p className="text-gray-600 mt-1">Quản lý và xem chi tiết các phiếu đặt lịch của bạn</p>
                  </div>
                </div>
              </div>
              <div className="bg-gradient-to-r from-blue-100 to-purple-100 rounded-xl px-6 py-3 border-2 border-blue-200">
                <div className="text-sm text-gray-600 mb-1">Tổng số phiếu</div>
                <div className="text-3xl font-bold text-blue-600">{items.length}</div>
                {totalPages > 1 && (
                  <div className="text-xs text-gray-500 mt-1">
                    Trang {currentPage}/{totalPages}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="mb-8">
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl border border-white/50 p-2">
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedTab('appointments')}
                className={`flex-1 px-6 py-4 rounded-2xl font-semibold transition-all flex items-center justify-center ${
                  selectedTab === 'appointments'
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg scale-105'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Stethoscope className="h-5 w-5 mr-2" />
                Lịch khám bác sĩ
                {appointments.length > 0 && (
                  <span className={`ml-2 px-2 py-1 rounded-full text-xs font-bold ${
                    selectedTab === 'appointments' ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'
                  }`}>
                    {appointments.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setSelectedTab('health')}
                className={`flex-1 px-6 py-4 rounded-2xl font-semibold transition-all flex items-center justify-center ${
                  selectedTab === 'health'
                    ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-lg scale-105'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Heart className="h-5 w-5 mr-2" />
                Gói khám sức khỏe
                {packageBookings.filter(p => p.package_type === 'health').length > 0 && (
                  <span className={`ml-2 px-2 py-1 rounded-full text-xs font-bold ${
                    selectedTab === 'health' ? 'bg-white/20 text-white' : 'bg-pink-100 text-pink-600'
                  }`}>
                    {packageBookings.filter(p => p.package_type === 'health').length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setSelectedTab('lab')}
                className={`flex-1 px-6 py-4 rounded-2xl font-semibold transition-all flex items-center justify-center ${
                  selectedTab === 'lab'
                    ? 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-lg scale-105'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <FlaskConical className="h-5 w-5 mr-2" />
                Gói xét nghiệm
                {packageBookings.filter(p => p.package_type === 'lab').length > 0 && (
                  <span className={`ml-2 px-2 py-1 rounded-full text-xs font-bold ${
                    selectedTab === 'lab' ? 'bg-white/20 text-white' : 'bg-cyan-100 text-cyan-600'
                  }`}>
                    {packageBookings.filter(p => p.package_type === 'lab').length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Receipts Grid */}
        {items.length === 0 ? (
          <div className="bg-white rounded-3xl shadow-xl p-12 text-center">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <FileText className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Chưa có phiếu đặt lịch</h3>
            <p className="text-gray-600 text-lg mb-6">Bạn chưa có phiếu đặt lịch nào</p>
            <Link
              to="/doctors"
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              <Calendar className="h-5 w-5 mr-2" />
              Đặt lịch ngay
            </Link>
          </div>
        ) : (
          <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedItems.map((it) => {
                // Render appointment card
                if (selectedTab === 'appointments') {
                  const slot = it.AppointmentSlot
                  const patientName = it.Patient?.Profile?.full_name || '—'
                  const doctorName = slot?.Doctor?.Profile?.full_name || `Bác sĩ #${slot?.doctor_id || '—'}`
                  const dateStr = slot?.start_at ? fmtShortDate(slot.start_at) : '—'
                  const fullDateStr = slot?.start_at ? fmtDate(slot.start_at) : '—'
                  const timeStr = slot?.start_at && slot?.end_at ? `${fmtTime(slot.start_at)} - ${fmtTime(slot.end_at)}` : '—'
                  const roomStr = slot?.Room?.name || slot?.Room?.code || '—'
                  const method = it.reason === 'BHYT' ? 'BHYT' : (it.reason || 'Thanh toán thường')
                  
                  return (
                    <div
                      key={it.id}
                      className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border-2 border-transparent hover:border-blue-300 transform hover:-translate-y-2"
                    >
                      {/* Card Header */}
                      <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                        <div className="relative z-10">
                          <div className="flex items-center justify-between mb-4">
                            <div className="bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-lg">
                              <span className="text-sm font-bold">Mã: #{it.id}</span>
                            </div>
                            {getStatusBadge(it.status)}
                          </div>
                          <div className="flex items-center">
                            <Calendar className="h-5 w-5 mr-2 text-blue-200" />
                            <span className="font-semibold">{fullDateStr}</span>
                          </div>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-6">
                        <div className="space-y-4">
                          {/* Doctor */}
                          <div className="flex items-start">
                            <div className="bg-blue-100 p-2 rounded-lg mr-3">
                              <User className="h-5 w-5 text-blue-600" />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-semibold text-gray-500 mb-1">Bác sĩ</p>
                              <p className="text-sm font-bold text-gray-900">{doctorName}</p>
                            </div>
                          </div>

                          {/* Patient */}
                          <div className="flex items-start">
                            <div className="bg-purple-100 p-2 rounded-lg mr-3">
                              <User className="h-5 w-5 text-purple-600" />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-semibold text-gray-500 mb-1">Người đặt</p>
                              <p className="text-sm font-bold text-gray-900">{patientName}</p>
                            </div>
                          </div>

                          {/* Time */}
                          <div className="flex items-start">
                            <div className="bg-green-100 p-2 rounded-lg mr-3">
                              <Clock className="h-5 w-5 text-green-600" />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-semibold text-gray-500 mb-1">Khung giờ</p>
                              <p className="text-sm font-bold text-gray-900">{timeStr}</p>
                            </div>
                          </div>

                          {/* Room */}
                          <div className="flex items-start">
                            <div className="bg-orange-100 p-2 rounded-lg mr-3">
                              <MapPin className="h-5 w-5 text-orange-600" />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-semibold text-gray-500 mb-1">Phòng khám</p>
                              <p className="text-sm font-bold text-gray-900">{roomStr}</p>
                            </div>
                          </div>

                          {/* Payment Method */}
                          <div className="flex items-start">
                            <div className="bg-pink-100 p-2 rounded-lg mr-3">
                              <CreditCard className="h-5 w-5 text-pink-600" />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-semibold text-gray-500 mb-1">Hình thức thanh toán</p>
                              <p className="text-sm font-bold text-gray-900">{method}</p>
                            </div>
                          </div>
                        </div>

                        {/* Divider */}
                        <div className="border-t border-gray-200 my-5"></div>

                        {/* Action Button */}
                        <Link
                          to={`/booking/receipt?id=${it.id}`}
                          className="w-full bg-gradient-to-r from-blue-600 via-blue-700 to-purple-600 hover:from-blue-700 hover:via-blue-800 hover:to-purple-700 text-white font-bold py-3.5 px-4 rounded-xl transition-all duration-300 flex items-center justify-center shadow-lg hover:shadow-xl transform hover:scale-105 group"
                        >
                          <Eye className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />
                          Xem chi tiết
                        </Link>
                      </div>
                    </div>
                  )
                } else {
                  // Render package booking card
                  const packageType = it.package_type
                  const packageName = it.Package?.name || it.HealthPackage?.name || it.LabPackage?.name || 'Gói dịch vụ'
                  const appointmentDate = it.appointment_date ? fmtDate(it.appointment_date) : '—'
                  const appointmentTime = it.appointment_time || '—'
                  const patientName = it.Patient?.Profile?.full_name || '—'
                  const method = it.payment_method === 'BHYT' ? 'BHYT' : (it.payment_method || 'SEPAY')
                  const gradientClass = packageType === 'health' 
                    ? 'from-pink-600 to-rose-600' 
                    : 'from-cyan-600 to-teal-600'
                  const hoverGradientClass = packageType === 'health'
                    ? 'from-pink-700 to-rose-700'
                    : 'from-cyan-700 to-teal-700'
                  const Icon = packageType === 'health' ? Heart : FlaskConical
                  
                  return (
                    <div
                      key={it.id}
                      className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border-2 border-transparent hover:border-blue-300 transform hover:-translate-y-2"
                    >
                      {/* Card Header */}
                      <div className={`bg-gradient-to-r ${gradientClass} p-6 text-white relative overflow-hidden`}>
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                        <div className="relative z-10">
                          <div className="flex items-center justify-between mb-4">
                            <div className="bg-white/20 backdrop-blur-sm px-3 py-1.5 rounded-lg">
                              <span className="text-sm font-bold">Mã: #{it.id}</span>
                            </div>
                            {getStatusBadge(it.status)}
                          </div>
                          <div className="flex items-center mb-2">
                            <Icon className="h-5 w-5 mr-2 text-white/80" />
                            <span className="font-semibold text-sm">{packageType === 'health' ? 'Gói khám sức khỏe' : 'Gói xét nghiệm'}</span>
                          </div>
                          <div className="flex items-center">
                            <Calendar className="h-5 w-5 mr-2 text-white/80" />
                            <span className="font-semibold">{appointmentDate}</span>
                          </div>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-6">
                        <div className="space-y-4">
                          {/* Package Name */}
                          <div className="flex items-start">
                            <div className={`p-2 rounded-lg mr-3 ${packageType === 'health' ? 'bg-pink-100' : 'bg-cyan-100'}`}>
                              <Icon className={`h-5 w-5 ${packageType === 'health' ? 'text-pink-600' : 'text-cyan-600'}`} />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-semibold text-gray-500 mb-1">Gói dịch vụ</p>
                              <p className="text-sm font-bold text-gray-900 line-clamp-2">{packageName}</p>
                            </div>
                          </div>

                          {/* Patient */}
                          <div className="flex items-start">
                            <div className="bg-purple-100 p-2 rounded-lg mr-3">
                              <User className="h-5 w-5 text-purple-600" />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-semibold text-gray-500 mb-1">Người đặt</p>
                              <p className="text-sm font-bold text-gray-900">{patientName}</p>
                            </div>
                          </div>

                          {/* Time */}
                          {appointmentTime && (
                            <div className="flex items-start">
                              <div className="bg-green-100 p-2 rounded-lg mr-3">
                                <Clock className="h-5 w-5 text-green-600" />
                              </div>
                              <div className="flex-1">
                                <p className="text-xs font-semibold text-gray-500 mb-1">Giờ thực hiện</p>
                                <p className="text-sm font-bold text-gray-900">{appointmentTime}</p>
                              </div>
                            </div>
                          )}

                          {/* Payment Method */}
                          <div className="flex items-start">
                            <div className="bg-pink-100 p-2 rounded-lg mr-3">
                              <CreditCard className="h-5 w-5 text-pink-600" />
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-semibold text-gray-500 mb-1">Hình thức thanh toán</p>
                              <p className="text-sm font-bold text-gray-900">{method}</p>
                            </div>
                          </div>
                        </div>

                        {/* Divider */}
                        <div className="border-t border-gray-200 my-5"></div>

                        {/* Action Button */}
                        <Link
                          to={`/package-booking/receipt?bid=${it.id}`}
                          className={`w-full bg-gradient-to-r ${gradientClass} text-white font-bold py-3.5 px-4 rounded-xl transition-all duration-300 flex items-center justify-center shadow-lg hover:shadow-xl transform hover:scale-105 group hover:opacity-90`}
                        >
                          <Eye className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />
                          Xem chi tiết
                        </Link>
                      </div>
                    </div>
                  )
                }
              })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-white border-2 border-gray-200 rounded-xl hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold flex items-center"
              >
                <ChevronLeft className="h-5 w-5 mr-1" />
                Trước
              </button>
              
              <div className="flex gap-2">
                {[...Array(totalPages)].map((_, index) => {
                  const page = index + 1
                  // Show first page, last page, current page, and pages around current
                  if (
                    page === 1 ||
                    page === totalPages ||
                    (page >= currentPage - 1 && page <= currentPage + 1)
                  ) {
                    return (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`px-4 py-2 rounded-xl font-semibold transition-all ${
                          currentPage === page
                            ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg scale-110'
                            : 'bg-white border-2 border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    )
                  } else if (page === currentPage - 2 || page === currentPage + 2) {
                    return <span key={page} className="px-2 text-gray-400">...</span>
                  }
                  return null
                })}
              </div>
              
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-4 py-2 bg-white border-2 border-gray-200 rounded-xl hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold flex items-center"
              >
                Sau
                <ChevronRight className="h-5 w-5 ml-1" />
              </button>
            </div>
          )}
          </>
        )}
      </div>
    </div>
  )
}

export default BookingReceipts
