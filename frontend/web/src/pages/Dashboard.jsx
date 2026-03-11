// Dashboard cho bệnh nhân
import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'
import { useQuery } from 'react-query'
import {
  Calendar,
  FileText,
  Pill,
  User,
  Clock,
  ChevronRight,
  ChevronDown,
  Stethoscope,
  ClipboardList,
  Sparkles,
  Heart,
  Activity,
  Printer
} from 'lucide-react'
import { patientService, authService } from '../services/api'
import { printPrescription } from '../utils/printPrescription'
import toast from 'react-hot-toast'

const Dashboard = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [expandedEncounters, setExpandedEncounters] = useState({})
  const [selectedPrescription, setSelectedPrescription] = useState(null)

  // Redirect ADMIN, DOCTOR, STAFF away from patient dashboard
  useEffect(() => {
    if (user) {
      if (user.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true })
      } else if (user.role === 'DOCTOR') {
        navigate('/doctor', { replace: true })
      } else if (user.role === 'STAFF') {
        navigate('/staff', { replace: true })
      }
    }
  }, [user, navigate])

  // Fetch patient profile
  const { data: profileData, isLoading: isLoadingProfile } = useQuery(
    'patientProfile',
    async () => {
      try {
        const profile = await authService.getProfile()
        return profile
      } catch (error) {
        console.error('Failed to fetch profile:', error)
        return null
      }
    },
    { enabled: !!user }
  )

  // Fetch treatment history (includes encounters and prescriptions)
  const { data: historyData, isLoading: isLoadingHistory } = useQuery(
    'prescriptionHistory',
    patientService.getPrescriptionHistory,
    {
      enabled: !!user,
      onError: (error) => {
        if (error.response?.status !== 404) {
          toast.error('Không thể tải lịch sử khám bệnh')
        }
      }
    }
  )

  const toggleEncounter = (encounterId) => {
    setExpandedEncounters(prev => ({
      ...prev,
      [encounterId]: !prev[encounterId]
    }))
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Chưa có'
    const date = new Date(dateString)
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatDateOnly = (dateString) => {
    if (!dateString) return 'Chưa có'
    const date = new Date(dateString)
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  // Show loading or redirect if user is not a patient
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="h-8 w-8 text-gray-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Vui lòng đăng nhập</h2>
          <p className="text-gray-600">Bạn cần đăng nhập để xem bảng điều khiển</p>
        </div>
      </div>
    )
  }

  // If user is ADMIN, DOCTOR, or STAFF, they should be redirected (handled by useEffect)
  if (user.role === 'ADMIN' || user.role === 'DOCTOR' || user.role === 'STAFF') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang chuyển hướng...</p>
        </div>
      </div>
    )
  }

  const treatmentHistory = historyData?.treatment_history || []
  const summary = historyData?.summary || { total_visits: 0, total_prescriptions: 0 }
  const patientProfile = profileData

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
                    <Heart className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                      Xin chào, {patientProfile?.full_name || user.name || user.email}!
                    </h1>
                    <p className="text-gray-600 mt-2 text-lg">
                      Quản lý hồ sơ bệnh án và lịch sử khám bệnh của bạn
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg p-6 border-2 border-blue-100 hover:shadow-xl transition-all transform hover:-translate-y-1">
            <div className="flex items-center">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-4 mr-4 shadow-lg">
                <Stethoscope className="h-7 w-7 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Tổng Số Lần Khám</p>
                <p className="text-3xl font-bold text-gray-900">{summary.total_visits}</p>
              </div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg p-6 border-2 border-green-100 hover:shadow-xl transition-all transform hover:-translate-y-1">
            <div className="flex items-center">
              <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-4 mr-4 shadow-lg">
                <Pill className="h-7 w-7 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Tổng Đơn Thuốc</p>
                <p className="text-3xl font-bold text-gray-900">{summary.total_prescriptions}</p>
              </div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg p-6 border-2 border-purple-100 hover:shadow-xl transition-all transform hover:-translate-y-1">
            <div className="flex items-center">
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-4 mr-4 shadow-lg">
                <FileText className="h-7 w-7 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Hồ Sơ Bệnh Án</p>
                <p className="text-2xl font-bold text-gray-900">
                  {patientProfile ? 'Có' : 'Chưa có'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg p-6 border-2 border-orange-100 hover:shadow-xl transition-all transform hover:-translate-y-1">
            <div className="flex items-center">
              <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-4 mr-4 shadow-lg">
                <Calendar className="h-7 w-7 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-600 mb-1">Lần Khám Gần Nhất</p>
                <p className="text-sm font-bold text-gray-900">
                  {treatmentHistory[0]
                    ? formatDateOnly(treatmentHistory[0].visit_date)
                    : 'Chưa có'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Hồ Sơ Bệnh Án */}
          <div className="lg:col-span-1">
            <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-xl p-6 border-2 border-white/50">
              <div className="flex items-center mb-6">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-2 rounded-xl mr-3">
                  <FileText className="h-6 w-6 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">Hồ Sơ Bệnh Án</h2>
              </div>
              {isLoadingProfile ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                  <p className="text-gray-500 text-sm">Đang tải...</p>
                </div>
              ) : patientProfile ? (
                <div className="space-y-4">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border-2 border-blue-200">
                    <p className="text-xs font-semibold text-gray-600 mb-1">Họ và Tên</p>
                    <p className="text-lg font-bold text-gray-900">{patientProfile.full_name || 'Chưa cập nhật'}</p>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border-2 border-purple-200">
                    <p className="text-xs font-semibold text-gray-600 mb-1">Ngày Sinh</p>
                    <p className="text-lg font-bold text-gray-900">
                      {patientProfile.dob
                        ? formatDateOnly(patientProfile.dob)
                        : 'Chưa cập nhật'}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-pink-50 to-pink-100 rounded-xl p-4 border-2 border-pink-200">
                    <p className="text-xs font-semibold text-gray-600 mb-1">Giới Tính</p>
                    <p className="text-lg font-bold text-gray-900">
                      {patientProfile.gender
                        ? patientProfile.gender === 'MALE' ? 'Nam'
                          : patientProfile.gender === 'FEMALE' ? 'Nữ'
                            : 'Khác'
                        : 'Chưa cập nhật'}
                    </p>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border-2 border-green-200">
                    <p className="text-xs font-semibold text-gray-600 mb-1">Số Điện Thoại</p>
                    <p className="text-lg font-bold text-gray-900">{patientProfile.phone || 'Chưa cập nhật'}</p>
                  </div>
                  <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-4 border-2 border-orange-200">
                    <p className="text-xs font-semibold text-gray-600 mb-1">Địa Chỉ</p>
                    <p className="text-lg font-bold text-gray-900">{patientProfile.address || 'Chưa cập nhật'}</p>
                  </div>
                  <button
                    onClick={() => navigate('/profile')}
                    className="w-full mt-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-3 rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    Cập Nhật Hồ Sơ
                  </button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FileText className="h-8 w-8 text-gray-400" />
                  </div>
                  <p className="text-gray-600 mb-6 font-medium">Chưa có hồ sơ bệnh án</p>
                  <button
                    onClick={() => navigate('/profile')}
                    className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    Tạo Hồ Sơ
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Lưu Trữ Những Lần Khám */}
          <div className="lg:col-span-2">
            <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-xl p-6 border-2 border-white/50">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                  <div className="bg-gradient-to-br from-green-500 to-green-600 p-2 rounded-xl mr-3">
                    <ClipboardList className="h-6 w-6 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900">Lưu Trữ Những Lần Khám</h2>
                </div>
                <div className="bg-gradient-to-r from-green-100 to-emerald-100 px-4 py-2 rounded-xl border-2 border-green-200">
                  <span className="text-sm font-bold text-green-800">
                    {treatmentHistory.length} lần khám
                  </span>
                </div>
              </div>

              {isLoadingHistory ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Đang tải lịch sử khám bệnh...</p>
                </div>
              ) : treatmentHistory.length === 0 ? (
                <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl border-2 border-gray-200">
                  <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Stethoscope className="h-10 w-10 text-gray-400" />
                  </div>
                  <p className="text-xl font-bold text-gray-700 mb-2">Bạn chưa khám</p>
                  <p className="text-gray-600">Chưa có lịch sử khám bệnh nào</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {treatmentHistory.map((encounter) => (
                    <div
                      key={encounter.encounter_id}
                      className="bg-white rounded-2xl border-2 border-gray-200 overflow-hidden hover:border-blue-300 transition-all shadow-md hover:shadow-lg"
                    >
                      {/* Header - Clickable để expand */}
                      <div
                        onClick={() => toggleEncounter(encounter.encounter_id)}
                        className="p-5 bg-gradient-to-r from-gray-50 to-blue-50 hover:from-blue-50 hover:to-purple-50 cursor-pointer transition-all flex items-center justify-between border-b-2 border-gray-200"
                      >
                        <div className="flex items-center flex-1">
                          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-3 mr-4 shadow-md">
                            <Stethoscope className="h-5 w-5 text-white" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-4 flex-wrap">
                              <p className="font-bold text-gray-900 text-lg">
                                {formatDateOnly(encounter.visit_date)}
                              </p>
                              {encounter.doctor && (
                                <p className="text-sm font-semibold text-blue-600 bg-blue-100 px-3 py-1 rounded-full">
                                  BS. {encounter.doctor.name}
                                </p>
                              )}
                            </div>
                            {encounter.summary && (
                              <p className="text-sm text-gray-600 mt-2 line-clamp-1">
                                {encounter.summary}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          {encounter.prescriptions && encounter.prescriptions.length > 0 && (
                            <span className="bg-gradient-to-r from-green-500 to-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-md">
                              {encounter.prescriptions.length} đơn thuốc
                            </span>
                          )}
                          {expandedEncounters[encounter.encounter_id] ? (
                            <ChevronDown className="h-6 w-6 text-gray-400" />
                          ) : (
                            <ChevronRight className="h-6 w-6 text-gray-400" />
                          )}
                        </div>
                      </div>

                      {/* Expanded Content - Thông Tin Mỗi Lần Khám */}
                      {expandedEncounters[encounter.encounter_id] && (
                        <div className="p-6 bg-gradient-to-br from-white to-gray-50">
                          <div className="flex justify-end mb-4">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                printPrescription(encounter, patientProfile);
                              }}
                              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-md font-semibold"
                            >
                              <Printer className="h-4 w-4" />
                              In Đơn Thuốc
                            </button>
                          </div>
                          <div className="space-y-6">
                            {/* Thông tin cơ bản */}
                            <div className="grid grid-cols-2 gap-4">
                              <div className="bg-blue-50 rounded-xl p-4 border-2 border-blue-200">
                                <p className="text-xs font-semibold text-gray-600 mb-1">Ngày Khám</p>
                                <p className="text-sm font-bold text-gray-900">{formatDate(encounter.visit_date)}</p>
                              </div>
                              {encounter.completed_date && (
                                <div className="bg-green-50 rounded-xl p-4 border-2 border-green-200">
                                  <p className="text-xs font-semibold text-gray-600 mb-1">Ngày Hoàn Thành</p>
                                  <p className="text-sm font-bold text-gray-900">{formatDate(encounter.completed_date)}</p>
                                </div>
                              )}
                              {encounter.doctor && (
                                <div className="bg-purple-50 rounded-xl p-4 border-2 border-purple-200">
                                  <p className="text-xs font-semibold text-gray-600 mb-1">Bác Sĩ</p>
                                  <p className="text-sm font-bold text-gray-900">BS. {encounter.doctor.name}</p>
                                </div>
                              )}
                              {encounter.appointment?.slot?.room && (
                                <div className="bg-orange-50 rounded-xl p-4 border-2 border-orange-200">
                                  <p className="text-xs font-semibold text-gray-600 mb-1">Phòng Khám</p>
                                  <p className="text-sm font-bold text-gray-900">{encounter.appointment.slot.room}</p>
                                </div>
                              )}
                            </div>

                            {/* Tóm tắt */}
                            {encounter.summary && (
                              <div className="bg-gradient-to-br from-yellow-50 to-amber-50 rounded-xl p-4 border-2 border-yellow-200">
                                <p className="text-sm font-bold text-gray-700 mb-2 flex items-center">
                                  <Activity className="h-4 w-4 mr-2 text-yellow-600" />
                                  Tóm Tắt
                                </p>
                                <p className="text-sm text-gray-900 leading-relaxed">
                                  {encounter.summary}
                                </p>
                              </div>
                            )}

                            {/* Chẩn đoán */}
                            {encounter.diagnoses && encounter.diagnoses.length > 0 && (
                              <div>
                                <p className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                  <Sparkles className="h-4 w-4 mr-2 text-purple-600" />
                                  Chẩn Đoán
                                </p>
                                <div className="space-y-2">
                                  {encounter.diagnoses.map((dx, idx) => (
                                    <div key={idx} className="bg-gradient-to-r from-yellow-50 to-amber-50 border-l-4 border-yellow-500 p-4 rounded-xl shadow-sm">
                                      <p className="text-sm font-bold text-gray-900">
                                        {dx.code} {dx.is_primary && <span className="text-yellow-700">(Chẩn đoán chính)</span>}
                                      </p>
                                      <p className="text-xs text-gray-600 mt-1">{dx.description}</p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Đơn Thuốc */}
                            {encounter.prescriptions && encounter.prescriptions.length > 0 && (
                              <div>
                                <p className="text-sm font-bold text-gray-700 mb-3 flex items-center">
                                  <Pill className="h-4 w-4 mr-2 text-green-600" />
                                  Đơn Thuốc
                                </p>
                                <div className="space-y-3">
                                  {encounter.prescriptions.map((prescription) => (
                                    <div
                                      key={prescription.id}
                                      className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-4 shadow-sm"
                                    >
                                      <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center">
                                          <div className="bg-green-600 p-2 rounded-lg mr-3">
                                            <Pill className="h-4 w-4 text-white" />
                                          </div>
                                          <p className="text-sm font-bold text-gray-900">
                                            Đơn thuốc #{prescription.id}
                                          </p>
                                        </div>
                                        <p className="text-xs font-semibold text-gray-600 bg-white px-3 py-1 rounded-full">
                                          {formatDate(prescription.created_at)}
                                        </p>
                                      </div>
                                      {prescription.doctor && (
                                        <p className="text-xs font-semibold text-gray-700 mb-2 bg-white px-3 py-1.5 rounded-lg inline-block">
                                          Bác sĩ: {prescription.doctor.name}
                                        </p>
                                      )}
                                      {prescription.note && (
                                        <p className="text-xs text-gray-700 mb-3 italic bg-white p-2 rounded-lg border border-gray-200">
                                          📝 Ghi chú: {prescription.note}
                                        </p>
                                      )}
                                      {prescription.items && prescription.items.length > 0 && (
                                        <div className="mt-3 space-y-2">
                                          {prescription.items.map((item, itemIdx) => (
                                            <div key={itemIdx} className="bg-white p-3 rounded-lg border-2 border-green-100 shadow-sm">
                                              <p className="font-bold text-gray-900 text-sm mb-1">
                                                {item.medication.name}
                                              </p>
                                              <p className="text-xs text-gray-700 mb-1">
                                                {item.dosage && `Liều dùng: ${item.dosage}`}
                                                {item.frequency && ` - ${item.frequency}`}
                                                {item.duration_days && ` - ${item.duration_days} ngày`}
                                              </p>
                                              <p className="text-xs font-semibold text-gray-700">
                                                Số lượng: {item.quantity} {item.medication.unit}
                                              </p>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
