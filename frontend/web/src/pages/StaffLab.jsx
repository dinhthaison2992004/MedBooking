import React, { useEffect, useState } from 'react'
import adminApi from '../services/adminApi'
import { FlaskConical, User, Clock, FileText, CheckCircle, AlertCircle, Upload } from 'lucide-react'
import toast from 'react-hot-toast'

const StaffLab = () => {
  const [rows, setRows] = useState([])
  const [status, setStatus] = useState('pending')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ result_text: '', result_value: '', unit: '', reference_range: '', file_url: '' })

  const load = async () => {
    try { 
      setLoading(true)
      const res = await adminApi.get(`/lab/orders`, { params: { status } })
      setRows(res.data || res)
    } catch (e) { 
      setError(e?.response?.data?.message || 'Không tải được đơn xét nghiệm')
      toast.error(e?.response?.data?.message || 'Không tải được đơn xét nghiệm')
    } finally { 
      setLoading(false) 
    }
  }
  useEffect(() => { load() }, [status])

  const takeOrder = async (id) => { 
    try { 
      await adminApi.patch(`/lab/orders/${id}/status`, { status: 'in_progress' })
      toast.success('Nhận đơn thành công!')
      await load() 
    } catch (e) { 
      toast.error(e?.response?.data?.message || 'Không thể nhận đơn')
    } 
  }
  
  const openResult = (o) => { 
    setEditing(o)
    setForm({ 
      result_text: o.LabResult?.result_text || '', 
      result_value: o.LabResult?.result_value || '', 
      unit: o.LabResult?.result_unit || '', 
      reference_range: o.LabResult?.reference_range || '', 
      file_url: o.LabResult?.file_url || '' 
    }) 
  }
  
  const saveResult = async () => { 
    try { 
      await adminApi.post(`/lab/orders/${editing.id}/results`, form)
      toast.success('Lưu kết quả thành công!')
      setEditing(null)
      await load() 
    } catch (e) { 
      toast.error(e?.response?.data?.message || 'Lưu kết quả thất bại')
    } 
  }

  const getStatusBadge = (statusKey) => {
    const statusViMap = { 
      'pending': 'Chờ xử lý', 
      'in_progress': 'Đang xử lý', 
      'completed': 'Hoàn thành', 
      'cancelled': 'Đã hủy', 
      'ordered': 'Đã đặt' 
    }
    const displayStatus = statusViMap[statusKey] || statusKey
    const statusClass = statusKey === 'completed' 
      ? 'bg-gradient-to-r from-green-500 to-green-600 text-white border-2 border-green-300'
      : statusKey === 'in_progress' 
      ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white border-2 border-blue-300'
      : statusKey === 'cancelled' 
      ? 'bg-gradient-to-r from-red-500 to-red-600 text-white border-2 border-red-300'
      : 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-white border-2 border-yellow-300'
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusClass}`}>
        {displayStatus}
      </span>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-pink-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
          Xét nghiệm
        </h1>
        <p className="text-gray-600 text-lg">Quản lý và nhập kết quả xét nghiệm</p>
      </div>

      {/* Filter */}
      <div className="mb-6 bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
        <div className="flex items-center justify-between">
          <label className="block text-sm font-semibold text-gray-700 flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-purple-600" />
            Lọc theo trạng thái
          </label>
          <select 
            value={status} 
            onChange={e=>setStatus(e.target.value)} 
            className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent w-full max-w-xs transition-all bg-white"
          >
            <option value="pending">Chờ xử lý</option>
            <option value="in_progress">Đang làm</option>
            <option value="completed">Hoàn thành</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="bg-white rounded-2xl shadow-xl p-12 text-center border border-gray-100">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang tải...</p>
        </div>
      ) : error ? (
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-red-200">
          <div className="flex items-center gap-3 text-red-600">
            <AlertCircle className="w-6 h-6" />
            <p className="text-lg font-semibold">{error}</p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <FlaskConical className="w-6 h-6" />
              Danh sách đơn xét nghiệm
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Thời gian</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Bệnh nhân</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Gói/Xét nghiệm</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Trạng thái</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Hành động</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 text-sm">
                {rows.map(o => {
                  const displayStatusMap = { 'ordered': 'pending', 'processing': 'in_progress', 'completed': 'completed', 'cancelled': 'cancelled' }
                  const statusKey = displayStatusMap[o.status] || o.status
                  const patientName = o.Encounter?.Patient?.Profile?.full_name || '-'
                  return (
                    <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-gray-400" />
                          <span>{new Date(o.ordered_at || o.created_at || o.createdAt || Date.now()).toLocaleString('vi-VN')}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-gray-400" />
                          <span className="font-semibold">{patientName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-gray-400" />
                          <span>{o.test_name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(statusKey)}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        {statusKey === 'pending' && (
                          <button 
                            onClick={()=>takeOrder(o.id)} 
                            className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all shadow-md hover:shadow-lg font-semibold"
                          >
                            Nhận
                          </button>
                        )}
                        <button 
                          onClick={()=>openResult(o)} 
                          className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-600 text-white rounded-lg hover:from-purple-600 hover:to-pink-700 transition-all shadow-md hover:shadow-lg font-semibold"
                        >
                          Nhập kết quả
                        </button>
                      </td>
                    </tr>
                  )
                })}
                {!rows.length && (
                  <tr>
                    <td className="px-6 py-12 text-center" colSpan={5}>
                      <FlaskConical className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500 text-lg">Không có đơn</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Result Modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-gray-200">
            <div className="bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-4 rounded-t-2xl">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <FileText className="w-6 h-6" />
                Kết quả: {editing.LabPackage?.name || editing.test_name}
              </h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Giá trị</label>
                  <input 
                    value={form.result_value} 
                    onChange={e=>setForm({...form, result_value: e.target.value})} 
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                    placeholder="Nhập giá trị kết quả"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Đơn vị</label>
                  <input 
                    value={form.unit} 
                    onChange={e=>setForm({...form, unit: e.target.value})} 
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                    placeholder="Đơn vị đo"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Khoảng tham chiếu</label>
                  <input 
                    value={form.reference_range} 
                    onChange={e=>setForm({...form, reference_range: e.target.value})} 
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                    placeholder="Khoảng giá trị bình thường"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    Link file/ảnh
                  </label>
                  <input 
                    value={form.file_url} 
                    onChange={e=>setForm({...form, file_url: e.target.value})} 
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                    placeholder="URL file hoặc ảnh kết quả"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Mô tả thêm</label>
                  <textarea 
                    value={form.result_text} 
                    onChange={e=>setForm({...form, result_text: e.target.value})} 
                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all" 
                    rows={4} 
                    placeholder="Nhập mô tả hoặc ghi chú thêm về kết quả xét nghiệm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <button 
                  onClick={()=>setEditing(null)} 
                  className="px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-all font-semibold"
                >
                  Đóng
                </button>
                <button 
                  onClick={saveResult} 
                  className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all shadow-lg hover:shadow-xl font-semibold"
                >
                  Lưu kết quả
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default StaffLab
