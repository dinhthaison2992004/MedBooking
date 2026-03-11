import React, { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { departmentService } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { Calendar, MapPin, Stethoscope, Star, Clock, Search, Filter, X, Award, User, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react'

const DoctorsList = () => {
  const [doctors, setDoctors] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [departmentsLoading, setDepartmentsLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12 // 4 columns x 3 rows
  const navigate = useNavigate()
  const { user } = useAuth()

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const params = {}
        // Chỉ filter theo date/time khi cả hai đều có giá trị
        if (selectedDate && selectedTime) {
          params.date = selectedDate
          params.time = selectedTime
        }
        if (selectedDepartment) {
          params.departmentId = selectedDepartment
        }
        const res = await api.get('/doctor-schedules/public/available-doctors', { params })
        setDoctors(Array.isArray(res.data) ? res.data : [])
      } catch (e) {
        setError(e.response?.data?.message || 'Không thể tải danh sách bác sĩ')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [selectedDate, selectedTime, selectedDepartment])

  // Load departments
  useEffect(() => {
    const loadDepartments = async () => {
      try {
        setDepartmentsLoading(true)
        const data = await departmentService.getAllDepartments()
        setDepartments(Array.isArray(data) ? data : [])
      } catch (e) {
        console.error('Failed to load departments:', e)
      } finally {
        setDepartmentsLoading(false)
      }
    }
    loadDepartments()
  }, [])

  const getAvatarUrl = (doctor) => {
    if (doctor.Profile?.avatar_url) {
      if (doctor.Profile.avatar_url.startsWith('http')) {
        return doctor.Profile.avatar_url
      }
      return `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}${doctor.Profile.avatar_url}`
    }
    const gender = doctor.Profile?.gender || 'MALE'
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.Profile?.full_name || 'Doctor')}&background=0ea5e9&color=fff&size=200&bold=true`
  }

  // Filter doctors based on search term and department
  const filteredDoctors = useMemo(() => {
    let filtered = [...doctors]

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim()
      filtered = filtered.filter((doctor) => {
        const name = doctor.Profile?.full_name?.toLowerCase() || ''
        const specialty = doctor.Specialty?.name?.toLowerCase() || ''
        const department = doctor.Department?.name?.toLowerCase() || ''
        const bio = doctor.bio?.toLowerCase() || ''
  return (
          name.includes(term) ||
          specialty.includes(term) ||
          department.includes(term) ||
          bio.includes(term)
        )
      })
    }

    if (selectedDepartment) {
      filtered = filtered.filter((doctor) => {
        return doctor.Department?.id?.toString() === selectedDepartment.toString()
      })
    }

    return filtered
  }, [doctors, searchTerm, selectedDepartment])

  // Pagination
  const totalPages = Math.ceil(filteredDoctors.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedDoctors = filteredDoctors.slice(startIndex, endIndex)

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, selectedDepartment, selectedDate, selectedTime])

  const handleBookAppointment = (doctor) => {
    const target = `/doctors/${doctor.id}/schedule`
                  const token = localStorage.getItem('token')
                  if (!user || !token) {
                    navigate(`/login?redirect=${encodeURIComponent(target)}`)
                  } else {
                    navigate(target)
                  }
  }

  const clearFilters = () => {
    setSearchTerm('')
    setSelectedDepartment('')
    setSelectedDate('')
    setSelectedTime('')
  }

  const hasActiveFilters = searchTerm.trim() || selectedDepartment || selectedDate || selectedTime

  // Skeleton Loading
  const SkeletonCard = () => (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100 animate-pulse">
      <div className="h-56 bg-gradient-to-br from-gray-200 to-gray-300"></div>
      <div className="p-6">
        <div className="h-6 bg-gray-200 rounded mb-3"></div>
        <div className="h-4 bg-gray-200 rounded mb-2 w-3/4"></div>
        <div className="h-4 bg-gray-200 rounded mb-4 w-1/2"></div>
        <div className="h-10 bg-gray-200 rounded"></div>
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8">
            <div className="h-10 bg-gray-200 rounded w-64 mx-auto mb-4 animate-pulse"></div>
            <div className="h-5 bg-gray-200 rounded w-96 mx-auto animate-pulse"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 via-white to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center mb-4">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-3 rounded-2xl shadow-lg">
              <Stethoscope className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
            Danh Sách Bác Sĩ
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Chọn bác sĩ phù hợp và đặt lịch khám ngay hôm nay
          </p>
        </div>

        {/* Search and Filter Section */}
        <div className="mb-10">
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl p-6 border border-white/50">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Search Box */}
              <div className="lg:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Search className="h-4 w-4 mr-2 text-blue-600" />
                  Tìm kiếm bác sĩ
                </label>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Tìm theo tên, chuyên khoa, khoa..."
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

              {/* Department Filter */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Filter className="h-4 w-4 mr-2 text-purple-600" />
                  Khoa
                </label>
                <div className="relative">
                  <Filter className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
                  <select
                    value={selectedDepartment}
                    onChange={(e) => setSelectedDepartment(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-gray-900 appearance-none bg-white transition-all"
                    disabled={departmentsLoading}
                  >
                    <option value="">Tất cả</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date Filter */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Calendar className="h-4 w-4 mr-2 text-green-600" />
                  Ngày khám
                </label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full pl-12 pr-4 py-3.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-gray-900 bg-white transition-all"
                  />
                </div>
              </div>

              {/* Time Filter */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Clock className="h-4 w-4 mr-2 text-orange-600" />
                  Giờ khám
                </label>
                <div className="relative">
                  <Clock className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
                  <input
                    type="time"
                    value={selectedTime}
                    onChange={(e) => setSelectedTime(e.target.value)}
                    disabled={!selectedDate}
                    className="w-full pl-12 pr-4 py-3.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-gray-900 bg-white transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            {/* Active Filters & Clear Button */}
            {hasActiveFilters && (
              <div className="mt-6 flex items-center justify-between pt-6 border-t border-gray-200">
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
                  {selectedDepartment && (
                    <span className="inline-flex items-center px-4 py-1.5 bg-purple-100 text-purple-800 rounded-full text-sm font-medium shadow-sm">
                      Khoa: {departments.find((d) => d.id.toString() === selectedDepartment.toString())?.name}
                      <button
                        onClick={() => setSelectedDepartment('')}
                        className="ml-2 hover:text-purple-900 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </span>
                  )}
                  {selectedDate && (
                    <span className="inline-flex items-center px-4 py-1.5 bg-green-100 text-green-800 rounded-full text-sm font-medium shadow-sm">
                      Ngày: {new Date(selectedDate).toLocaleDateString('vi-VN')}
                      <button
                        onClick={() => { setSelectedDate(''); setSelectedTime(''); }}
                        className="ml-2 hover:text-green-900 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </span>
                  )}
                  {selectedTime && (
                    <span className="inline-flex items-center px-4 py-1.5 bg-orange-100 text-orange-800 rounded-full text-sm font-medium shadow-sm">
                      Giờ: {selectedTime}
                      <button
                        onClick={() => setSelectedTime('')}
                        className="ml-2 hover:text-orange-900 transition-colors"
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
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Hiển thị <span className="font-bold text-gray-900 text-base">{paginatedDoctors.length}</span> trong tổng số{' '}
                  <span className="font-bold text-gray-900 text-base">{filteredDoctors.length}</span> bác sĩ
                  {filteredDoctors.length !== doctors.length && (
                    <span className="ml-2">(từ {doctors.length} bác sĩ tổng cộng)</span>
                  )}
                  {totalPages > 1 && (
                    <span className="ml-2 text-gray-500">- Trang {currentPage}/{totalPages}</span>
                  )}
                </div>
                {filteredDoctors.length === 0 && doctors.length > 0 && (
                  <div className="text-sm text-orange-600 font-medium flex items-center">
                    <Search className="h-4 w-4 mr-1" />
                    Không tìm thấy bác sĩ nào phù hợp
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Doctors Grid */}
        {doctors.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl shadow-xl">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Stethoscope className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">
              Hiện chưa có bác sĩ nào
            </h3>
            <p className="text-gray-600 text-lg">Vui lòng quay lại sau</p>
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl shadow-xl">
            <div className="w-24 h-24 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Search className="h-12 w-12 text-orange-500" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">
              Không tìm thấy bác sĩ
            </h3>
            <p className="text-gray-600 mb-6 text-lg">Không có bác sĩ nào phù hợp với tiêu chí tìm kiếm</p>
            <button
              onClick={clearFilters}
              className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {paginatedDoctors.map((doctor, index) => (
              <div
                key={doctor.id}
                className="group bg-white rounded-3xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden border-2 border-transparent hover:border-blue-300 transform hover:-translate-y-3"
                style={{
                  animationDelay: `${index * 0.1}s`
                }}
              >
                {/* Avatar Section */}
                <div className="relative h-64 bg-gradient-to-br from-blue-100 via-purple-100 to-pink-100 overflow-hidden">
                  <img
                    src={getAvatarUrl(doctor)}
                    alt={doctor.Profile?.full_name || 'Bác sĩ'}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    onError={(e) => {
                      e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.Profile?.full_name || 'Doctor')}&background=0ea5e9&color=fff&size=400&bold=true`
                    }}
                  />
                  {/* Badge */}
                  <div className="absolute top-4 right-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-full text-xs font-bold flex items-center shadow-xl backdrop-blur-sm">
                    <Calendar className="h-4 w-4 mr-1.5" />
                    Có lịch
                  </div>
                  {/* Shine effect */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                  {/* Sparkle effect */}
                  <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                    <Sparkles className="h-5 w-5 text-yellow-400 animate-pulse" />
                  </div>
                </div>

                {/* Content Section */}
                <div className="p-6">
                  {/* Name */}
                  <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-1 group-hover:text-blue-600 transition-colors">
                    {doctor.Profile?.full_name || 'Bác sĩ'}
                  </h3>

                  {/* Specialty */}
                  {doctor.Specialty?.name && (
                    <div className="flex items-center mb-3 bg-blue-50 rounded-lg px-3 py-2">
                      <Stethoscope className="h-4 w-4 text-blue-600 mr-2 flex-shrink-0" />
                      <span className="text-sm font-semibold text-blue-700">
                        {doctor.Specialty.name}
                      </span>
                    </div>
                  )}

                  {/* Department */}
                  {doctor.Department?.name && (
                    <div className="flex items-center mb-3">
                      <MapPin className="h-4 w-4 text-gray-400 mr-2 flex-shrink-0" />
                      <span className="text-sm text-gray-600 font-medium">
                        {doctor.Department.name}
                      </span>
                    </div>
                  )}

                  {/* Bio */}
                  {doctor.bio && (
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2 h-10 leading-relaxed">
                      {doctor.bio}
                    </p>
                  )}

                  {/* License */}
                  {doctor.license_no && (
                    <div className="flex items-center text-xs text-gray-500 mb-4">
                      <Award className="h-3 w-3 mr-1.5" />
                      Mã số: {doctor.license_no}
                    </div>
                  )}

                  {/* Divider */}
                  <div className="border-t border-gray-200 my-5"></div>

                  {/* Action Button */}
                  <button
                    onClick={() => handleBookAppointment(doctor)}
                    className="w-full bg-gradient-to-r from-blue-600 via-blue-700 to-purple-600 hover:from-blue-700 hover:via-blue-800 hover:to-purple-700 text-white font-bold py-3.5 px-4 rounded-xl transition-all duration-300 flex items-center justify-center shadow-lg hover:shadow-xl transform hover:scale-105 group"
                  >
                    <Calendar className="h-5 w-5 mr-2 group-hover:rotate-12 transition-transform" />
                    Đặt Lịch Ngay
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
    </div>
  )
}

export default DoctorsList
