import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import DoctorLayout from '../components/DoctorLayout'
import { doctorAppointmentsService } from '../services/api'
import { History, User, Phone, Building, CreditCard, CheckCircle, X, Eye, Calendar, Filter, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'

const DoctorAppointmentsHistory = () => {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const navigate = useNavigate()

  useEffect(() => {
    loadData()
  }, [filter])

  const loadData = async () => {
    try {
      setLoading(true)
      const allAppts = await doctorAppointmentsService.getAll()
      
      let filtered = allAppts || []
      if (filter === 'completed') {
        filtered = filtered.filter(a => a.status === 'completed')
      } else if (filter === 'cancelled') {
        filtered = filtered.filter(a => a.status === 'cancelled')
      }
      
      filtered.sort((a, b) => new Date(b.start_at) - new Date(a.start_at))
      
      setAppointments(filtered)
    } catch (e) {
      setError(e?.response?.data?.message || 'Không tải được lịch sử ca khám')
    } finally {
      setLoading(false)
    }
  }

  const formatDateTime = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleComplete = async (appointmentId) => {
    if (!window.confirm('Xác nhận hoàn thành khám cho ca này?')) return
    
    try {
      await doctorAppointmentsService.updateStatus(appointmentId, 'completed')
      toast.success('Đã đánh dấu hoàn thành khám')
      loadData()
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Cập nhật trạng thái thất bại')
    }
  }

  const getStatusBadge = (status) => {
    const statusMap = {
      'pending': { label: 'Chờ xác nhận', class: 'bg-gradient-to-r from-yellow-100 to-yellow-200 text-yellow-800 border-yellow-300' },
      'confirmed': { label: 'Đã xác nhận', class: 'bg-gradient-to-r from-blue-100 to-blue-200 text-blue-800 border-blue-300' },
      'checked_in': { label: 'Đã đến', class: 'bg-gradient-to-r from-purple-100 to-purple-200 text-purple-800 border-purple-300' },
      'completed': { label: 'Đã khám', class: 'bg-gradient-to-r from-green-100 to-green-200 text-green-800 border-green-300' },
      'cancelled': { label: 'Đã hủy', class: 'bg-gradient-to-r from-red-100 to-red-200 text-red-800 border-red-300' },
      'no_show': { label: 'Không đến', class: 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-800 border-gray-300' }
    }
    const statusInfo = statusMap[status] || { label: status, class: 'bg-gray-100 text-gray-800' }
    return (
      <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full border-2 ${statusInfo.class}`}>
        {statusInfo.label}
      </span>
    )
  }

  return (
    <DoctorLayout>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 via-white to-purple-50 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50 mb-6">
            <div className="bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 px-8 py-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>
              
              <div className="relative z-10 flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <div className="bg-white/20 backdrop-blur-sm p-3 rounded-xl">
                    <History className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-white mb-1 flex items-center">
                      <Sparkles className="h-6 w-6 mr-2" />
                      Các ca đã được đặt
                    </h1>
                    <p className="text-indigo-100 text-lg">Lịch sử các ca khám đã được đặt</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Filter */}
          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-lg p-4 mb-6 border-2 border-white/50">
            <div className="flex items-center gap-3">
              <Filter className="h-5 w-5 text-gray-600" />
              <span className="text-sm font-semibold text-gray-700 mr-2">Lọc theo:</span>
              <button
                onClick={() => setFilter('all')}
                className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  filter === 'all' 
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg' 
                    : 'bg-white text-gray-700 border-2 border-gray-300 hover:bg-gray-50'
                }`}
              >
                Tất cả
              </button>
              <button
                onClick={() => setFilter('completed')}
                className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  filter === 'completed' 
                    ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-lg' 
                    : 'bg-white text-gray-700 border-2 border-gray-300 hover:bg-gray-50'
                }`}
              >
                Đã hoàn thành
              </button>
              <button
                onClick={() => setFilter('cancelled')}
                className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  filter === 'cancelled' 
                    ? 'bg-gradient-to-r from-red-600 to-pink-600 text-white shadow-lg' 
                    : 'bg-white text-gray-700 border-2 border-gray-300 hover:bg-gray-50'
                }`}
              >
                Đã hủy
              </button>
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl p-12 text-center border-2 border-white/50">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600 text-lg font-medium">Đang tải...</p>
            </div>
          ) : error ? (
            <div className="bg-red-50 border-2 border-red-200 text-red-700 px-6 py-4 rounded-2xl font-medium">{error}</div>
          ) : (
            <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-blue-600" />
                          Thời gian
                        </div>
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-purple-600" />
                          Bệnh nhân
                        </div>
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-green-600" />
                          SĐT
                        </div>
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <Building className="h-4 w-4 text-orange-600" />
                          Phòng
                        </div>
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <CreditCard className="h-4 w-4 text-indigo-600" />
                          Thanh toán
                        </div>
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Trạng thái</th>
                      <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Hành động</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {appointments.map(a => (
                      <tr key={a.id} className="hover:bg-blue-50/30 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-gray-900">{formatDateTime(a.start_at)}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-gray-900">{a.patient || '-'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-600">{a.phone || '-'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-600">{a.room || '-'}</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-600">
                            {a.payment_method === 'BHYT' ? 'BHYT' : 
                             a.payment_method === 'Sepay' ? 'Sepay' : 
                             a.payment_method === 'Đặt tại quầy' ? 'Đặt tại quầy' : 
                             a.payment_method || '-'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(a.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="flex gap-2 justify-end">
                            {a.patient_id ? (
                              <>
                                <Link 
                                  to={`/doctor/patients/${a.patient_id}/record`}
                                  className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all font-semibold shadow-md hover:shadow-lg text-sm"
                                >
                                  <Eye className="h-4 w-4 mr-1" />
                                  Hồ sơ
                                </Link>
                                {a.status !== 'completed' && a.status !== 'cancelled' && (
                                  <button
                                    onClick={() => handleComplete(a.id)}
                                    className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all font-semibold shadow-md hover:shadow-lg text-sm"
                                  >
                                    <CheckCircle className="h-4 w-4 mr-1" />
                                    Hoàn thành
                                  </button>
                                )}
                              </>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {appointments.length === 0 && (
                      <tr>
                        <td className="px-6 py-12 text-center" colSpan={7}>
                          <div className="bg-gray-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                            <History className="h-10 w-10 text-gray-400" />
                          </div>
                          <p className="text-gray-600 font-medium text-lg">Không có ca khám nào</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </DoctorLayout>
  )
}

export default DoctorAppointmentsHistory
