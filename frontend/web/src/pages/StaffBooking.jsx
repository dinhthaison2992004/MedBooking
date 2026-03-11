import React, { useState, useEffect } from 'react'
import { toast } from 'react-hot-toast'
import { staffBookingService, departmentService, doctorService, doctorSchedulePublicService } from '../services/api'
import StaffLayout from '../components/StaffLayout'

const StaffBooking = () => {
  const [searchPhone, setSearchPhone] = useState('')
  const [searchNationalId, setSearchNationalId] = useState('')
  const [patient, setPatient] = useState(null)
  const [searching, setSearching] = useState(false)
  const [departments, setDepartments] = useState([])
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [doctors, setDoctors] = useState([])
  const [loadingDoctors, setLoadingDoctors] = useState(false)
  const [selectedDoctor, setSelectedDoctor] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [availableSlots, setAvailableSlots] = useState([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [patientName, setPatientName] = useState('')
  const [reason, setReason] = useState('')
  const [booking, setBooking] = useState(false)

  useEffect(() => {
    loadDepartments()
  }, [])

  useEffect(() => {
    if (selectedDepartment) {
      loadDoctorsByDepartment()
    } else {
      setDoctors([])
      setSelectedDoctor('')
    }
  }, [selectedDepartment])

  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      loadAvailableSlots()
    } else {
      setAvailableSlots([])
      setSelectedSlot(null)
    }
  }, [selectedDoctor, selectedDate])

  const loadDepartments = async () => {
    try {
      const res = await departmentService.getAllDepartments()
      setDepartments(res || [])
    } catch (err) {
      console.error('Load departments error:', err)
      toast.error('Không tải được danh sách khoa')
    }
  }

  const loadDoctorsByDepartment = async () => {
    try {
      setLoadingDoctors(true)
      setSelectedDoctor('')
      setAvailableSlots([])
      const res = await doctorService.publicListDoctors(selectedDepartment)
      setDoctors(res || [])
      if (res && res.length === 0) {
        toast.info('Khoa này chưa có bác sĩ nào')
      }
    } catch (err) {
      console.error('Load doctors error:', err)
      toast.error('Không tải được danh sách bác sĩ')
      setDoctors([])
    } finally {
      setLoadingDoctors(false)
    }
  }

  const loadAvailableSlots = async () => {
    if (!selectedDoctor || !selectedDate) return
    
    try {
      setLoadingSlots(true)
      setSelectedSlot(null)
      const res = await doctorSchedulePublicService.getDoctorSlots(selectedDoctor, selectedDate)
      
      // Filter slots that are available (not full, not blocked)
      const available = (res || []).filter(slot => {
        if (slot.status === 'blocked' || slot.status === 'closed') return false
        const taken = slot.taken_count || 0
        const capacity = slot.capacity || 0
        return taken < capacity
      })
      
      setAvailableSlots(available)
      if (available.length === 0) {
        toast.info('Không còn khung giờ trống cho bác sĩ này trong ngày đã chọn')
      }
    } catch (err) {
      console.error('Load slots error:', err)
      toast.error('Không tải được khung giờ')
      setAvailableSlots([])
    } finally {
      setLoadingSlots(false)
    }
  }

  const handleSearchPatient = async (e) => {
    e.preventDefault()
    if (!searchPhone && !searchNationalId) {
      toast.error('Vui lòng nhập số điện thoại hoặc CCCD')
      return
    }

    setSearching(true)
    try {
      const res = await staffBookingService.findPatient(searchPhone, searchNationalId)
      if (res.found) {
        setPatient(res)
        setPatientName(res.profile.full_name || '')
        toast.success('Tìm thấy bệnh nhân trong hệ thống')
      } else {
        setPatient(res)
        setPatientName(res.profile.full_name || '')
        toast.success('Bệnh nhân mới, sẽ được tạo mới khi đặt lịch')
      }
    } catch (err) {
      if (err.response?.status === 403) {
        toast.error('Bạn không có quyền truy cập. Vui lòng đăng nhập lại với tài khoản STAFF hoặc ADMIN')
        // Redirect to login
        setTimeout(() => {
          window.location.href = '/login'
        }, 2000)
      } else if (err.response?.status === 401) {
        toast.error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại')
        setTimeout(() => {
          window.location.href = '/login'
        }, 2000)
      } else if (err.response?.status === 404) {
        // Bệnh nhân chưa có trong hệ thống - OK, sẽ tạo mới khi đặt lịch
        toast.success('Bệnh nhân mới, sẽ được tạo mới khi đặt lịch')
        setPatient({ found: false, profile: { full_name: '', phone: searchPhone, national_id: searchNationalId } })
      } else {
        toast.error(err.response?.data?.message || 'Không tìm thấy bệnh nhân')
      }
    } finally {
      setSearching(false)
    }
  }

  const handleBookAppointment = async (e) => {
    e.preventDefault()
    if (!selectedDepartment) {
      toast.error('Vui lòng chọn khoa')
      return
    }
    if (!selectedDoctor) {
      toast.error('Vui lòng chọn bác sĩ')
      return
    }
    if (!selectedDate) {
      toast.error('Vui lòng chọn ngày khám')
      return
    }
    if (!selectedSlot) {
      toast.error('Vui lòng chọn khung giờ')
      return
    }

    if (!patientName.trim()) {
      toast.error('Vui lòng nhập tên bệnh nhân')
      return
    }

    setBooking(true)
    try {
      const payload = {
        slot_id: selectedSlot.id,
        patient_phone: searchPhone || patient?.profile?.phone,
        patient_national_id: searchNationalId || patient?.profile?.national_id,
        patient_name: patientName,
        reason: reason || 'Đặt tại quầy'
      }

      const res = await staffBookingService.bookForPatient(payload)
      toast.success('Đặt lịch thành công!')
      
      // Show appointment details
      if (res.appointment) {
        const appt = res.appointment
        const slot = appt.AppointmentSlot
        const patientName = appt.Patient?.Profile?.full_name || 'Bệnh nhân'
        const doctorName = slot?.Doctor?.Profile?.full_name || ''
        const roomName = slot?.Room?.name || slot?.Room?.code || ''
        const date = new Date(slot?.start_at).toLocaleDateString('vi-VN')
        const time = new Date(slot?.start_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
        
        alert(`✅ Đặt lịch thành công!\n\nBệnh nhân: ${patientName}\nBác sĩ: ${doctorName}\nPhòng: ${roomName}\nNgày: ${date} ${time}`)
      }
      
      // Reset form
      setSearchPhone('')
      setSearchNationalId('')
      setPatient(null)
      setPatientName('')
      setSelectedDepartment('')
      setSelectedDoctor('')
      setSelectedDate('')
      setSelectedSlot(null)
      setReason('')
      setAvailableSlots([])
    } catch (err) {
      toast.error(err.response?.data?.message || 'Đặt lịch thất bại')
    } finally {
      setBooking(false)
    }
  }

  return (
    <StaffLayout>
      <div className="p-6 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Đặt lịch khám cho bệnh nhân</h1>

        {/* Search Patient */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">1. Tìm bệnh nhân</h2>
          <form onSubmit={handleSearchPatient} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
                <input
                  type="text"
                  value={searchPhone}
                  onChange={(e) => setSearchPhone(e.target.value)}
                  placeholder="0123456789"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">CCCD/CMND</label>
                <input
                  type="text"
                  value={searchNationalId}
                  onChange={(e) => setSearchNationalId(e.target.value)}
                  placeholder="001234567890"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {searching ? 'Đang tìm...' : 'Tìm bệnh nhân'}
            </button>
          </form>

          {patient && (
            <div className="mt-4 p-4 bg-gray-50 rounded-md">
              <h3 className="font-semibold mb-2">Thông tin bệnh nhân:</h3>
              <p><strong>Tên:</strong> {patient.profile?.full_name || 'Chưa có'}</p>
              <p><strong>SĐT:</strong> {patient.profile?.phone || 'Chưa có'}</p>
              <p><strong>CCCD:</strong> {patient.profile?.national_id || 'Chưa có'}</p>
              {patient.found && <p className="text-green-600 mt-2">✅ Đã tìm thấy trong hệ thống</p>}
              {!patient.found && <p className="text-blue-600 mt-2">ℹ️ Bệnh nhân mới, sẽ được tạo khi đặt lịch</p>}
            </div>
          )}
        </div>

        {/* Select Doctor & Slot */}
        {patient && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">2. Chọn khoa, bác sĩ và khung giờ</h2>
            <form onSubmit={handleBookAppointment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên bệnh nhân *</label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Chọn khoa *</label>
                <select
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Chọn khoa...</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name} {dept.code ? `(${dept.code})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Chọn bác sĩ *</label>
                  <select
                    value={selectedDoctor}
                    onChange={(e) => setSelectedDoctor(e.target.value)}
                    required
                    disabled={!selectedDepartment || loadingDoctors}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  >
                    <option value="">
                      {!selectedDepartment 
                        ? 'Vui lòng chọn khoa trước' 
                        : loadingDoctors 
                        ? 'Đang tải...' 
                        : 'Chọn bác sĩ...'}
                    </option>
                    {doctors.map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.Profile?.full_name || 'Bác sĩ'}
                        {doctor.Specialty ? ` - ${doctor.Specialty.name}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ngày khám *</label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {selectedDoctor && selectedDate && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Khung giờ trống</label>
                  {loadingSlots ? (
                    <div className="text-center py-4 text-gray-500">Đang tải khung giờ...</div>
                  ) : availableSlots.length > 0 ? (
                    <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                      {availableSlots.map((slot) => {
                        const startTime = new Date(slot.start_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
                        const taken = slot.taken_count || 0
                        const capacity = slot.capacity || 0
                        const available = capacity - taken
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`px-3 py-2 border rounded-md text-sm ${
                              selectedSlot?.id === slot.id
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white border-gray-300 hover:border-blue-500 hover:bg-blue-50'
                            }`}
                          >
                            <div className="font-medium">{startTime}</div>
                            <div className="text-xs opacity-75">Còn {available} chỗ</div>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-4 text-gray-500 bg-gray-50 rounded-md">
                      Không còn khung giờ trống. Vui lòng chọn bác sĩ hoặc ngày khác.
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lý do khám</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Lý do khám (tùy chọn)"
                />
              </div>

              <button
                type="submit"
                disabled={booking || !selectedSlot}
                className="w-full px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
              >
                {booking ? 'Đang đặt lịch...' : 'Xác nhận đặt lịch'}
              </button>
            </form>
          </div>
        )}

      </div>
    </StaffLayout>
  )
}

export default StaffBooking

