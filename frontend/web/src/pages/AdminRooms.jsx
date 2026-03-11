import React, { useEffect, useState } from 'react'
import { adminService } from '../services/adminApi'
import { Plus, Edit, Trash2, Search } from 'lucide-react'
import toast from 'react-hot-toast'

const AdminRooms = () => {
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)

  const load = async () => {
    try {
      setLoading(true)
      const data = await adminService.getRoomsAdmin()
      setRooms(data)
    } catch (e) {
      toast.error('Không thể tải phòng')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = rooms.filter(r => (r.name || r.code || '').toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
            Quản Lý Phòng
          </h1>
          <p className="text-gray-600 text-lg">Tạo, cập nhật, xóa phòng khám</p>
        </div>
        <button onClick={()=>{setEditing(null); setShowModal(true)}} className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all font-semibold">
          <Plus className="w-5 h-5 mr-2"/> Thêm Phòng
        </button>
      </div>

      <div className="mb-4 relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Tìm phòng..." className="w-full pl-10 pr-3 py-2 border rounded" />
      </div>

      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4">
          <h2 className="text-xl font-bold text-white">Danh Sách Phòng</h2>
        </div>
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mã</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tên</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map(r => (
              <tr key={r.id}>
                <td className="px-6 py-3">{r.code}</td>
                <td className="px-6 py-3">{r.name}</td>
                <td className="px-6 py-3 text-right">
                  <button onClick={()=>{setEditing(r); setShowModal(true)}} className="text-blue-600 hover:text-blue-800 mr-3"><Edit className="w-5 h-5"/></button>
                  <button onClick={async ()=>{ if(confirm('Xóa phòng?')) { await adminService.deleteRoom(r.id); toast.success('Đã xóa'); load() } }} className="text-red-600 hover:text-red-800"><Trash2 className="w-5 h-5"/></button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={3} className="px-6 py-8 text-center text-gray-500">Không có dữ liệu</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <RoomModal room={editing} onClose={()=>setShowModal(false)} onSaved={()=>{ setShowModal(false); load() }} />
      )}
    </div>
  )
}

const RoomModal = ({ room, onClose, onSaved }) => {
  const [form, setForm] = useState({ code: room?.code || '', name: room?.name || '' })
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (room) await adminService.updateRoom(room.id, form)
      else await adminService.createRoom(form)
      onSaved()
    } catch (e) {
      toast.error(e.response?.data?.message || 'Lưu thất bại')
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md border border-gray-100">
        <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">{room ? 'Chỉnh sửa phòng' : 'Thêm phòng'}</h3>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Mã *</label>
            <input required value={form.code} onChange={e=>setForm({...form, code: e.target.value})} className="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Tên</label>
            <input value={form.name} onChange={e=>setForm({...form, name: e.target.value})} className="w-full border rounded px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 border rounded">Hủy</button>
            <button disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50">{saving ? 'Đang lưu...' : 'Lưu'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AdminRooms


