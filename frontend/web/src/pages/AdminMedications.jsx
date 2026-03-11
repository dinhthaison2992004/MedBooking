import React, { useEffect, useState } from 'react'
import adminApi, { adminService } from '../services/adminApi'
import { Plus, Edit2, Trash2, Save, X, Pill } from 'lucide-react'

const AdminMedications = () => {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ code: '', name: '', unit: '', unit_price: '', stock_quantity: '', expiry_date: '', description: '', is_active: true })

  const load = async () => {
    try {
      setLoading(true)
      const data = await adminService.getMedications()
      setItems(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(e?.response?.data?.message || 'Không tải được danh sách thuốc')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const openNew = () => {
    setEditing(null)
    setForm({ code: '', name: '', unit: '', unit_price: '', stock_quantity: '', expiry_date: '', description: '', is_active: true })
    setShowModal(true)
  }
  const openEdit = (it) => {
    setEditing(it)
    setForm({ code: it.code || '', name: it.name || '', unit: it.unit || '', unit_price: it.unit_price ?? '', stock_quantity: it.stock_quantity ?? '', expiry_date: it.expiry_date ? it.expiry_date.substring(0,10) : '', description: it.description || '', is_active: it.is_active !== false })
    setShowModal(true)
  }
  const closeModal = () => { setShowModal(false); setEditing(null) }

  const submit = async (e) => {
    e.preventDefault()
    try {
      setError('')
      const payload = {
        ...form,
        unit_price: form.unit_price === '' ? null : Number(form.unit_price),
        stock_quantity: form.stock_quantity === '' ? null : Number(form.stock_quantity),
        expiry_date: form.expiry_date || null
      }
      console.log('Submitting medication payload:', payload)
      if (editing) await adminService.updateMedication(editing.id, payload)
      else await adminService.createMedication(payload)
      await load(); closeModal()
    } catch (err) {
      console.error('Medication save error:', err?.response?.data || err)
      const detail = err?.response?.data ? JSON.stringify(err.response.data) : err?.message
      setError((err?.response?.data?.message || 'Lưu thuốc thất bại') + (detail ? ` — ${detail}` : ''))
    }
  }

  const remove = async (id) => {
    if (!window.confirm('Xóa thuốc này?')) return
    try { await adminService.deleteMedication(id); await load() } catch (e) { alert(e?.response?.data?.message || 'Xóa thất bại') }
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent flex items-center gap-3 mb-2">
              <Pill className="w-8 h-8 text-blue-600"/> Quản Lý Thuốc
            </h1>
            <p className="text-gray-600 text-lg">Danh mục thuốc sử dụng trong bệnh viện</p>
          </div>
          <button onClick={openNew} className="flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all font-semibold">
            <Plus className="w-5 h-5 mr-2"/> Thêm Thuốc
          </button>
        </div>

        {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">{error}</div>}

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4">
            <h2 className="text-xl font-bold text-white">Danh Sách Thuốc</h2>
          </div>
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mã</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tên</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Đơn vị</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Giá</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tồn kho</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Hạn dùng</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mô tả</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Thao tác</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {items.map(it => (
                <tr key={it.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 text-sm text-gray-900">{it.code || '-'}</td>
                  <td className="px-6 py-3 text-sm text-gray-900">{it.name}</td>
                  <td className="px-6 py-3 text-sm text-gray-700">{it.unit || '-'}</td>
                  <td className="px-6 py-3 text-sm text-gray-700">{it.unit_price != null ? Number(it.unit_price).toLocaleString('vi-VN') : '-'}</td>
                  <td className="px-6 py-3 text-sm text-gray-700">{it.stock_quantity != null ? Number(it.stock_quantity).toLocaleString('vi-VN') : '-'}</td>
                  <td className="px-6 py-3 text-sm text-gray-700">{it.expiry_date ? new Date(it.expiry_date).toLocaleDateString('vi-VN') : '-'}</td>
                  <td className="px-6 py-3 text-sm text-gray-500 max-w-xs truncate">{it.description || '-'}</td>
                  <td className="px-6 py-3"><span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${it.is_active !== false ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{it.is_active !== false ? 'Hoạt động' : 'Ngừng'}</span></td>
                  <td className="px-6 py-3 text-right">
                    <button onClick={()=>openEdit(it)} className="text-blue-600 hover:text-blue-900 mr-3" title="Sửa"><Edit2 className="w-5 h-5"/></button>
                    <button onClick={()=>remove(it.id)} className="text-red-600 hover:text-red-900" title="Xóa"><Trash2 className="w-5 h-5"/></button>
                  </td>
                </tr>
              ))}
              {!items.length && (
                <tr><td className="px-6 py-6 text-center text-gray-500" colSpan={6}>Chưa có thuốc</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {showModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-xl border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">{editing ? 'Chỉnh sửa thuốc' : 'Thêm thuốc'}</h2>
                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X className="w-6 h-6"/></button>
              </div>
              <form onSubmit={submit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Mã</label>
                  <input value={form.code} onChange={e=>setForm({...form, code: e.target.value})} className="w-full border rounded px-3 py-2" placeholder="MED_001" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tên *</label>
                  <input required value={form.name} onChange={e=>setForm({...form, name: e.target.value})} className="w-full border rounded px-3 py-2" placeholder="Paracetamol" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Đơn vị</label>
                  <input value={form.unit} onChange={e=>setForm({...form, unit: e.target.value})} className="w-full border rounded px-3 py-2" placeholder="viên, ống, chai..." />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Giá</label>
                    <input type="number" step="0.01" min="0" value={form.unit_price} onChange={e=>setForm({...form, unit_price: e.target.value})} className="w-full border rounded px-3 py-2" placeholder="5000" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Số lượng tồn</label>
                    <input type="number" step="0.01" min="0" value={form.stock_quantity} onChange={e=>setForm({...form, stock_quantity: e.target.value})} className="w-full border rounded px-3 py-2" placeholder="100" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hạn dùng</label>
                    <input type="date" value={form.expiry_date} onChange={e=>setForm({...form, expiry_date: e.target.value})} className="w-full border rounded px-3 py-2" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                  <textarea value={form.description} onChange={e=>setForm({...form, description: e.target.value})} rows={3} className="w-full border rounded px-3 py-2" placeholder="Ghi chú sử dụng" />
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={form.is_active} onChange={e=>setForm({...form, is_active: e.target.checked})} />
                  <span className="text-sm text-gray-700">Kích hoạt</span>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={closeModal} className="px-4 py-2 border rounded">Hủy</button>
                  <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center"><Save className="w-4 h-4 mr-2"/>Lưu</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
  )
}

export default AdminMedications


