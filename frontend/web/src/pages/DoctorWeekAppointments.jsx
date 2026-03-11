import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DoctorLayout from '../components/DoctorLayout'
import { doctorAppointmentsService } from '../services/api'

const DoctorWeekAppointments = () => {
  const [data, setData] = useState({ appointments: [], byDay: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const res = await doctorAppointmentsService.getWeek()
        setData(res || { appointments: [], byDay: [] })
      } catch (e) {
        setError(e?.response?.data?.message || 'Không tải được ca khám trong tuần')
      } finally { setLoading(false) }
    }
    load()
  }, [])

  return (
    <DoctorLayout>
      <div className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Ca khám trong tuần</h1>
          <Link to="/doctor" className="px-3 py-2 border rounded">← Quay lại</Link>
        </div>

        {loading ? (
          <div className="text-center text-gray-600">Đang tải...</div>
        ) : error ? (
          <div className="text-red-600">{error}</div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Thời gian</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bệnh nhân</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">SĐT</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phòng</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Hồ sơ</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 text-sm">
                {data.appointments.map(a => (
                  <tr key={a.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3">{new Date(a.start_at).toLocaleString('vi-VN')}</td>
                    <td className="px-6 py-3">{a.patient}</td>
                    <td className="px-6 py-3">{a.phone || '-'}</td>
                    <td className="px-6 py-3">{a.room || '-'}</td>
                    <td className="px-6 py-3">
                      {a.status === 'pending' ? 'Chờ xác nhận' :
                       a.status === 'confirmed' ? 'Đã xác nhận' :
                       a.status === 'checked_in' ? 'Đã đến' :
                       a.status === 'completed' ? 'Đã hoàn thành' :
                       a.status === 'cancelled' ? 'Đã hủy' :
                       a.status === 'no_show' ? 'Không đến' : a.status}
                    </td>
                    <td className="px-6 py-3 text-right">
                      {a.patient_id ? (
                        <Link to={`/doctor/patients/${a.patient_id}/record`} className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700">Xem hồ sơ</Link>
                      ) : '-'}
                    </td>
                  </tr>
                ))}
                {!data.appointments.length && (
                  <tr><td className="px-6 py-6 text-center text-gray-500" colSpan={6}>Không có ca khám</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DoctorLayout>
  )
}

export default DoctorWeekAppointments


