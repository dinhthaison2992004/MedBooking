// Các trang chính (Home, ProductList, UserProfile,…)
import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'
import { Calendar, Package, FlaskConical, Heart, CheckCircle, Search, Filter, X, ChevronLeft, ChevronRight, Sparkles, Clock, CreditCard } from 'lucide-react'
import { labPackageService, healthPackageService } from '../services/api'
import api from '../services/api'

const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

const generateNextWeekDates = () => {
  const today = new Date()
  const dayOfWeek = today.getDay()
  const daysUntilMonday = dayOfWeek === 0 ? 1 : (8 - dayOfWeek) % 7 || 7
  const nextMonday = new Date(today)
  nextMonday.setDate(today.getDate() + daysUntilMonday)
  nextMonday.setHours(0, 0, 0, 0)

  const dates = []
  for (let i = 0; i < 7; i++) {
    const date = new Date(nextMonday)
    date.setDate(nextMonday.getDate() + i)
    dates.push({
      iso: date.toISOString().split('T')[0],
      dayName: dayNames[date.getDay()],
      dayNumber: date.getDate(),
      label: `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`
    })
  }
  return dates
}

const generateTimeSlots = () => {
  const slots = []
  for (let hour = 8; hour < 17; hour++) {
    const start = `${pad(hour)}:00`
    const end = `${pad(hour + 1)}:00`
    slots.push({
      value: start,
      label: `${start} - ${end}`
    })
  }
  return slots
}

const ProductList = () => {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const type = searchParams.get('type') // 'lab' or 'health'
  
  const [packages, setPackages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bookingPackage, setBookingPackage] = useState(null)
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [bookingLoading, setBookingLoading] = useState(false)
  const [availableDates, setAvailableDates] = useState([])
  const [availableTimes, setAvailableTimes] = useState([])
  const [packagePayment, setPackagePayment] = useState(null)
  const [checkingPayment, setCheckingPayment] = useState(false)
  const [paymentConfirmed, setPaymentConfirmed] = useState(false)
  
  useEffect(() => {
    setAvailableTimes(generateTimeSlots())
  }, [])
  
  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('')
  const [priceRange, setPriceRange] = useState('all') // 'all', 'under-500k', '500k-1m', '1m-2m', 'over-2m'
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 9 // 3x3 grid

  useEffect(() => {
    const loadPackages = async () => {
      try {
        setLoading(true)
        setError('')
        
        if (type === 'lab') {
          const data = await labPackageService.getActive()
          setPackages(Array.isArray(data) ? data : [])
        } else if (type === 'health') {
          const data = await healthPackageService.getActive()
          setPackages(Array.isArray(data) ? data : [])
        } else {
          setPackages([])
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Không thể tải danh sách gói')
        setPackages([])
      } finally {
        setLoading(false)
      }
    }
    
    if (type) {
      loadPackages()
    } else {
      setPackages([])
      setLoading(false)
    }
  }, [type])

  // Filter packages
  const filteredPackages = useMemo(() => {
    let filtered = [...packages]

    // Filter by search term
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim()
      filtered = filtered.filter((pkg) => {
        const name = pkg.name?.toLowerCase() || ''
        const description = pkg.description?.toLowerCase() || ''
        return name.includes(term) || description.includes(term)
      })
    }

    // Filter by price range
    if (priceRange !== 'all') {
      filtered = filtered.filter((pkg) => {
        const price = pkg.price || 0
        switch (priceRange) {
          case 'under-500k':
            return price < 500000
          case '500k-1m':
            return price >= 500000 && price < 1000000
          case '1m-2m':
            return price >= 1000000 && price < 2000000
          case 'over-2m':
            return price >= 2000000
          default:
            return true
        }
      })
    }

    return filtered
  }, [packages, searchTerm, priceRange])

  // Pagination
  const totalPages = Math.ceil(filteredPackages.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedPackages = filteredPackages.slice(startIndex, endIndex)

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, priceRange])

  const handleBookPackage = (pkg) => {
    if (!user) {
      navigate('/login')
      return
    }
    setBookingPackage(pkg)
    setShowBookingModal(true)
    const dates = generateNextWeekDates()
    setAvailableDates(dates)
    setSelectedDate(dates[0]?.iso || '')
    setSelectedTime('')
    setPackagePayment(null)
    setPaymentConfirmed(false)
    setCheckingPayment(false)
  }

  const handleConfirmBooking = async () => {
    if (!selectedDate || !selectedTime || !bookingPackage) {
      alert('Vui lòng chọn ngày và giờ thực hiện.')
      return
    }

    try {
      setBookingLoading(true)
      setPackagePayment(null)
      const packageTypeValue = type === 'health' ? 'health' : 'lab'
      const bookingData = {
        package_type: packageTypeValue,
        package_id: bookingPackage.id,
        appointment_date: selectedDate,
        appointment_time: selectedTime,
        notes: `Đặt lịch ${packageTypeValue === 'lab' ? 'xét nghiệm' : 'khám sức khỏe'}: ${bookingPackage.name}`
      }

      const response = await api.post('/booking/package/sepay', bookingData)
      const booking = response.data?.booking
      const payment = response.data?.payment

      if (!booking?.id || !payment) {
        throw new Error('Không tạo được mã thanh toán')
      }

      setPackagePayment({
        bookingId: booking.id,
        qrCode: payment.qr_data_url || payment.qr_code,
        amount: payment.amount || response.data?.invoice?.total_amount,
        accountNumber: payment.account_number,
        accountName: payment.account_name,
        invoiceCode: response.data?.invoice?.code || payment.content
      })
      setPaymentConfirmed(false)
    } catch (err) {
      alert(err.response?.data?.message || 'Không thể đặt lịch. Vui lòng thử lại.')
    } finally {
      setBookingLoading(false)
    }
  }

  const checkPackagePayment = useCallback(async ({ silent = false, skipLoader = false } = {}) => {
    if (!packagePayment?.bookingId) return
    try {
      if (!skipLoader) setCheckingPayment(true)
      const res = await api.get(`/booking/package/booking/${packagePayment.bookingId}`)
      const status = res.data?.booking?.status
      if (status === 'confirmed') {
        setPaymentConfirmed(true)
        localStorage.setItem('lastPackageBooking', JSON.stringify({ bookingId: packagePayment.bookingId, method: 'SEPAY' }))
        window.location.href = `/package-booking/receipt?bid=${packagePayment.bookingId}`
        return
      }
      if (!silent) {
        alert('Thanh toán chưa được ghi nhận. Vui lòng đợi thêm ít phút.')
      }
    } catch (err) {
      if (!silent) {
        alert(err.response?.data?.message || err.message || 'Không kiểm tra được trạng thái thanh toán')
      }
    } finally {
      if (!skipLoader) setCheckingPayment(false)
    }
  }, [packagePayment])

  useEffect(() => {
    if (!packagePayment?.bookingId || paymentConfirmed) return
    const interval = setInterval(() => {
      checkPackagePayment({ silent: true, skipLoader: true })
    }, 5000)
    checkPackagePayment({ silent: true, skipLoader: true })
    return () => clearInterval(interval)
  }, [packagePayment?.bookingId, paymentConfirmed, checkPackagePayment])

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price)
  }

  const clearFilters = () => {
    setSearchTerm('')
    setPriceRange('all')
  }

  const hasActiveFilters = searchTerm.trim() || priceRange !== 'all'

  // Skeleton Loading
  const SkeletonCard = () => (
    <div className="bg-white rounded-3xl shadow-lg overflow-hidden border-2 border-gray-100 animate-pulse">
      <div className="h-56 bg-gradient-to-br from-gray-200 to-gray-300"></div>
      <div className="p-6">
        <div className="h-6 bg-gray-200 rounded mb-3"></div>
        <div className="h-4 bg-gray-200 rounded mb-2 w-3/4"></div>
        <div className="h-8 bg-gray-200 rounded mb-4"></div>
        <div className="h-12 bg-gray-200 rounded"></div>
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(9)].map((_, i) => (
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
              <X className="h-8 w-8 text-red-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Lỗi</h3>
            <p className="text-gray-600">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  if (!type) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-20 bg-white rounded-3xl shadow-xl">
            <Package className="h-20 w-20 text-gray-400 mx-auto mb-4" />
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Chọn loại đặt lịch</h2>
            <p className="text-gray-600 text-lg">Vui lòng chọn loại đặt lịch từ menu</p>
          </div>
        </div>
      </div>
    )
  }

  const title = type === 'lab' ? 'Đặt lịch xét nghiệm' : 'Đặt lịch khám sức khỏe'
  const description = type === 'lab' 
    ? 'Chọn gói xét nghiệm phù hợp với nhu cầu của bạn' 
    : 'Chọn gói khám sức khỏe phù hợp với nhu cầu của bạn'
  const Icon = type === 'lab' ? FlaskConical : Heart

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 via-white to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center mb-4">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-3 rounded-2xl shadow-lg">
              <Icon className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
            {title}
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            {description}
          </p>
        </div>

        {/* Search and Filter Section */}
        <div className="mb-10">
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl p-6 border border-white/50">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              {/* Search Box */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Search className="h-4 w-4 mr-2 text-blue-600" />
                  Tìm kiếm gói
                </label>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Tìm theo tên, mô tả..."
                    className="w-full pl-12 pr-12 py-3.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-400 transition-all bg-white"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Price Filter */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Filter className="h-4 w-4 mr-2 text-purple-600" />
                  Lọc theo giá
                </label>
                <select
                  value={priceRange}
                  onChange={(e) => setPriceRange(e.target.value)}
                  className="w-full px-4 py-3.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-gray-900 appearance-none bg-white transition-all"
                >
                  <option value="all">Tất cả mức giá</option>
                  <option value="under-500k">Dưới 500.000đ</option>
                  <option value="500k-1m">500.000đ - 1.000.000đ</option>
                  <option value="1m-2m">1.000.000đ - 2.000.000đ</option>
                  <option value="over-2m">Trên 2.000.000đ</option>
                </select>
              </div>
            </div>

            {/* Active Filters */}
            {hasActiveFilters && (
              <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-gray-700">Bộ lọc đang áp dụng:</span>
                  {searchTerm && (
                    <span className="inline-flex items-center px-4 py-1.5 bg-blue-100 text-blue-800 rounded-full text-sm font-medium shadow-sm">
                      Tìm: "{searchTerm}"
                      <button
                        onClick={() => setSearchTerm('')}
                        className="ml-2 hover:text-blue-900 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </span>
                  )}
                  {priceRange !== 'all' && (
                    <span className="inline-flex items-center px-4 py-1.5 bg-purple-100 text-purple-800 rounded-full text-sm font-medium shadow-sm">
                      Giá: {
                        priceRange === 'under-500k' ? 'Dưới 500.000đ' :
                        priceRange === '500k-1m' ? '500.000đ - 1.000.000đ' :
                        priceRange === '1m-2m' ? '1.000.000đ - 2.000.000đ' :
                        'Trên 2.000.000đ'
                      }
                      <button
                        onClick={() => setPriceRange('all')}
                        className="ml-2 hover:text-purple-900 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </span>
                  )}
                </div>
                <button
                  onClick={clearFilters}
                  className="text-sm text-blue-600 hover:text-blue-700 font-semibold flex items-center transition-colors px-3 py-1.5 hover:bg-blue-50 rounded-lg"
                >
                  <X className="h-4 w-4 mr-1" />
                  Xóa bộ lọc
                </button>
              </div>
            )}

            {/* Results Count */}
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="text-sm text-gray-600">
                Hiển thị <span className="font-bold text-gray-900 text-base">{paginatedPackages.length}</span> trong tổng số{' '}
                <span className="font-bold text-gray-900 text-base">{filteredPackages.length}</span> gói
                {filteredPackages.length !== packages.length && (
                  <span className="ml-2">(từ {packages.length} gói tổng cộng)</span>
                  )}
                </div>
            </div>
          </div>
        </div>

        {/* Packages Grid - 3 columns, max 9 items per page */}
        {packages.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl shadow-xl">
            <Icon className="h-20 w-20 text-gray-400 mx-auto mb-4" />
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Chưa có gói nào</h2>
            <p className="text-gray-600 text-lg">Hiện tại chưa có gói {type === 'lab' ? 'xét nghiệm' : 'khám sức khỏe'} nào khả dụng</p>
          </div>
        ) : filteredPackages.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl shadow-xl">
            <Search className="h-20 w-20 text-orange-400 mx-auto mb-4" />
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Không tìm thấy gói</h2>
            <p className="text-gray-600 text-lg mb-6">Không có gói nào phù hợp với tiêu chí tìm kiếm</p>
            <button
              onClick={clearFilters}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {paginatedPackages.map((pkg, index) => (
                <div
                  key={pkg.id}
                  className="group bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden border-2 border-transparent hover:border-blue-300 transform hover:-translate-y-3"
                  style={{
                    animationDelay: `${index * 0.1}s`
                  }}
                >
                  {/* Image/Icon Section */}
                  <div className="relative h-56 bg-gradient-to-br from-blue-100 via-purple-100 to-pink-100 overflow-hidden">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Icon className="h-24 w-24 text-blue-400 group-hover:scale-110 transition-transform duration-500" />
                    </div>
                    {/* Badge */}
                    {pkg.is_active && (
                      <div className="absolute top-4 right-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-full text-xs font-bold flex items-center shadow-xl backdrop-blur-sm">
                        <CheckCircle className="h-4 w-4 mr-1.5" />
                        Đang hoạt động
                      </div>
                    )}
                    {/* Sparkle effect */}
                    <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                      <Sparkles className="h-5 w-5 text-yellow-400 animate-pulse" />
                    </div>
                  </div>

                  {/* Content Section */}
                <div className="p-6">
                    <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-blue-600 transition-colors min-h-[3rem]">
                      {pkg.name}
                  </h3>
                    
                    {pkg.description && (
                      <p className="text-gray-600 text-sm mb-4 line-clamp-3 leading-relaxed min-h-[4rem]">
                        {pkg.description}
                      </p>
                    )}
                    
                    <div className="mb-5">
                      <span className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                        {formatPrice(pkg.price)}
                    </span>
                    </div>
                    
                    <button
                      onClick={() => handleBookPackage(pkg)}
                      className="w-full bg-gradient-to-r from-blue-600 via-blue-700 to-purple-600 hover:from-blue-700 hover:via-blue-800 hover:to-purple-700 text-white font-bold py-3.5 px-4 rounded-xl transition-all duration-300 flex items-center justify-center shadow-lg hover:shadow-xl transform hover:scale-105 group"
                    >
                      <Calendar className="h-5 w-5 mr-2 group-hover:rotate-12 transition-transform" />
                      Đặt lịch ngay
                    </button>
                    </div>
                  </div>
              ))}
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

      {/* Booking Modal */}
      {showBookingModal && bookingPackage && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border-2 border-gray-100">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
              <h2 className="text-2xl font-bold">Đặt lịch {type === 'lab' ? 'xét nghiệm' : 'khám sức khỏe'}</h2>
            </div>
            
            <div className="p-6">
              <div className="mb-6 bg-gray-50 rounded-xl p-4">
                <p className="text-sm text-gray-600 mb-2">Gói đã chọn:</p>
                <p className="font-bold text-gray-900 text-lg mb-2">{bookingPackage.name}</p>
                <p className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  {formatPrice(bookingPackage.price)}
                </p>
              </div>

              {!packagePayment ? (
                <>
                  <div className="mb-6">
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      Chọn ngày
                    </label>
                    <div className="grid grid-cols-3 gap-3">
                      {availableDates.map((date) => (
                        <button
                          key={date.iso}
                          onClick={() => {
                            setSelectedDate(date.iso)
                            setSelectedTime('')
                          }}
                          className={`rounded-2xl border-2 px-4 py-3 text-center transition-all ${
                            selectedDate === date.iso
                              ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-lg'
                              : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300 hover:bg-blue-50'
                          }`}
                        >
                          <p className="text-xs font-semibold">{date.dayName}</p>
                          <p className="text-2xl font-bold">{date.dayNumber}</p>
                          <p className="text-xs text-gray-500">{date.label}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedDate && (
                    <div className="mb-6">
                      <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center">
                        <Clock className="h-4 w-4 mr-2 text-blue-600" />
                        Chọn giờ thực hiện
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {availableTimes.map((slot) => (
                          <button
                            key={slot.value}
                            onClick={() => setSelectedTime(slot.value)}
                            className={`rounded-2xl border-2 px-4 py-3 text-center text-sm font-semibold transition-all ${
                              selectedTime === slot.value
                                ? 'border-purple-500 bg-purple-50 text-purple-700 shadow-lg'
                                : 'border-gray-200 bg-white text-gray-700 hover:border-purple-300 hover:bg-purple-50'
                            }`}
                          >
                            {slot.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setShowBookingModal(false)
                        setBookingPackage(null)
                        setPackagePayment(null)
                        setPaymentConfirmed(false)
                        setSelectedTime('')
                      }}
                      className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 transition-all font-semibold"
                      disabled={bookingLoading}
                    >
                      Hủy
                    </button>
                    <button
                      onClick={handleConfirmBooking}
                      disabled={!selectedDate || !selectedTime || bookingLoading}
                      className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    >
                      {bookingLoading ? 'Đang tạo mã thanh toán...' : 'Xác nhận & tạo QR'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="mt-4 space-y-5">
                  {paymentConfirmed ? (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center">
                      <CheckCircle className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
                      <p className="font-semibold text-emerald-700">Đã nhận thanh toán - đang mở phiếu hẹn...</p>
                    </div>
                  ) : (
                    <>
                      <div className="bg-gradient-to-r from-emerald-50 to-white border border-emerald-100 rounded-3xl p-4 text-center">
                        <p className="text-sm text-gray-600">Bước 2/2</p>
                        <p className="text-lg font-semibold text-gray-900 mt-1">Quét QR để hoàn tất</p>
                        <p className="text-sm text-gray-500 mt-1">
                          Hệ thống tự động kiểm tra mỗi 5 giây và sẽ chuyển tới phiếu đặt khi nhận được tiền.
                        </p>
                      </div>
                      <div className="flex flex-col items-center gap-3">
                        {packagePayment.qrCode && (
                          <img
                            src={packagePayment.qrCode}
                            alt="Sepay QR"
                            className="w-56 h-56 object-contain border-2 border-gray-100 rounded-3xl bg-white shadow-lg"
                          />
                        )}
                        <div className="text-sm text-gray-700 text-center space-y-1">
                          <div>
                            Số tiền:{' '}
                            <span className="font-semibold">
                              {new Intl.NumberFormat('vi-VN').format(packagePayment.amount || 0)} đ
                            </span>
                          </div>
                          {packagePayment.accountNumber && (
                            <div>
                              STK: <span className="font-mono font-semibold">{packagePayment.accountNumber}</span>
                            </div>
                          )}
                          {packagePayment.accountName && (
                            <div>
                              Chủ tài khoản: <span className="font-semibold">{packagePayment.accountName}</span>
                            </div>
                          )}
                          {packagePayment.invoiceCode && (
                            <div>
                              Nội dung: <span className="font-mono">{packagePayment.invoiceCode}</span>
                            </div>
                          )}
                        </div>
                        {checkingPayment && (
                          <p className="text-xs text-blue-600">Đang kiểm tra thanh toán...</p>
                        )}
                      </div>
                      <button
                        onClick={() => setPackagePayment(null)}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-all font-semibold"
                      >
                        Chọn lại ngày giờ
                      </button>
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

export default ProductList
