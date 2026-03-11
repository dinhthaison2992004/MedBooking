import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { patientService } from '../services/api'
import { toast } from 'react-hot-toast'

const PatientPrescriptionHistory = () => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedEncounter, setSelectedEncounter] = useState(null)

  useEffect(() => {
    loadHistory()
  }, [])

  const loadHistory = async () => {
    try {
      setLoading(true)
      const res = await patientService.getPrescriptionHistory()
      setData(res)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không tải được lịch sử đơn thuốc')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Đang tải lịch sử điều trị...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!data || !data.treatment_history || data.treatment_history.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Lịch sử điều trị</h1>
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600">Bạn chưa có lịch sử điều trị nào</p>
          </div>
        </div>
      </div>
    )
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A'
    return new Date(dateStr).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Lịch sử điều trị</h1>
          <p className="text-gray-600 mt-2">
            Tổng số lần khám: <strong>{data.summary?.total_visits || 0}</strong> | 
            Tổng số đơn thuốc: <strong>{data.summary?.total_prescriptions || 0}</strong>
          </p>
        </div>

        <div className="space-y-6">
          {data.treatment_history.map((visit) => (
            <div key={visit.encounter_id} className="bg-white rounded-lg shadow overflow-hidden">
              {/* Visit Header */}
              <div className="bg-blue-50 px-6 py-4 border-b border-blue-100">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      Lần khám ngày {formatDate(visit.visit_date)}
                    </h3>
                    {visit.doctor && (
                      <p className="text-sm text-gray-600 mt-1">
                        Bác sĩ: <strong>{visit.doctor.name}</strong>
                      </p>
                    )}
                    {visit.appointment?.slot && (
                      <p className="text-sm text-gray-600">
                        Phòng: {visit.appointment.slot.room}
                      </p>
                    )}
                  </div>
                  {visit.completed_date && (
                    <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                      Đã hoàn thành
                    </span>
                  )}
                </div>
              </div>

              <div className="p-6">
                {/* Diagnoses */}
                {visit.diagnoses && visit.diagnoses.length > 0 && (
                  <div className="mb-6">
                    <h4 className="font-semibold text-gray-900 mb-3">Chẩn đoán:</h4>
                    <div className="space-y-2">
                      {visit.diagnoses.map((dx, idx) => (
                        <div key={idx} className="bg-gray-50 p-3 rounded-md">
                          <span className="font-medium text-gray-700">{dx.code}</span>
                          {dx.description && (
                            <span className="text-gray-600 ml-2">- {dx.description}</span>
                          )}
                          {dx.is_primary && (
                            <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                              Chẩn đoán chính
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Summary */}
                {visit.summary && (
                  <div className="mb-6">
                    <h4 className="font-semibold text-gray-900 mb-2">Tóm tắt:</h4>
                    <p className="text-gray-700">{visit.summary}</p>
                  </div>
                )}

                {/* Prescriptions */}
                {visit.prescriptions && visit.prescriptions.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3">Đơn thuốc:</h4>
                    <div className="space-y-4">
                      {visit.prescriptions.map((prescription) => (
                        <div key={prescription.id} className="border border-gray-200 rounded-lg p-4">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <p className="font-medium text-gray-900">
                                Đơn thuốc ngày {formatDate(prescription.created_at)}
                              </p>
                              {prescription.doctor && (
                                <p className="text-sm text-gray-600">
                                  Bác sĩ kê: {prescription.doctor.name}
                                </p>
                              )}
                            </div>
                            <Link
                              to={`/prescriptions/${prescription.id}`}
                              className="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                            >
                              Xem chi tiết
                            </Link>
                          </div>

                          {prescription.note && (
                            <p className="text-sm text-gray-600 mb-3 italic">Ghi chú: {prescription.note}</p>
                          )}

                          {prescription.items && prescription.items.length > 0 && (
                            <div className="mt-3">
                              <table className="min-w-full text-sm">
                                <thead className="bg-gray-50">
                                  <tr>
                                    <th className="px-3 py-2 text-left text-gray-700">Thuốc</th>
                                    <th className="px-3 py-2 text-left text-gray-700">Liều lượng</th>
                                    <th className="px-3 py-2 text-left text-gray-700">Số lượng</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                  {prescription.items.map((item) => (
                                    <tr key={item.id}>
                                      <td className="px-3 py-2">
                                        <div>
                                          <span className="font-medium">{item.medication.name}</span>
                                          {item.medication.unit && (
                                            <span className="text-gray-500 ml-1">({item.medication.unit})</span>
                                          )}
                                        </div>
                                      </td>
                                      <td className="px-3 py-2 text-gray-700">
                                        {item.dosage && <span>{item.dosage}</span>}
                                        {item.frequency && <span className="ml-1">- {item.frequency}</span>}
                                        {item.duration_days > 0 && (
                                          <span className="ml-1">({item.duration_days} ngày)</span>
                                        )}
                                      </td>
                                      <td className="px-3 py-2 text-gray-700">
                                        {item.quantity} {item.medication.unit}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(!visit.prescriptions || visit.prescriptions.length === 0) && (
                  <p className="text-gray-500 italic">Không có đơn thuốc trong lần khám này</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default PatientPrescriptionHistory

