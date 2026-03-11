import React, { useEffect, useState } from 'react'
import { adminService } from '../services/adminApi'
import { authService } from '../services/api'

const AdminStaff = () => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [show, setShow] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '' })

  const load = async () => {
    try {
      setLoading(true)
      const res = await adminService.getUsers(1, 100, '', 'STAFF')
      setRows(res.users || [])
    } catch (e) { setError(e?.response?.data?.message || 'Không tải được danh sách nhân viên') } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const createStaff = async (e) => {
    e.preventDefault()
    try {
      setError('')
      const reg = await authService.register(form.name, form.email, form.password)
      const uid = reg?.user?.id || reg?.id
      if (uid) await adminService.updateUser(uid, { role: 'STAFF' })
      setShow(false)
      setForm({ name: '', email: '', password: '' })
      await load()
    } catch (err) {
      setError(err?.response?.data?.message || 'Tạo nhân viên thất bại')
    }
  }

  const setRole = async (id, role) => {
    try { await adminService.updateUser(id, { role }); await load() } catch (e) { alert(e?.response?.data?.message || 'Cập nhật thất bại') }
  }

  const toggleActive = async (id, is_active) => {
    try { await adminService.updateUser(id, { is_active }); await load() } catch (e) { alert(e?.response?.data?.message || 'Cập nhật thất bại') }
  }

  return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
              Quản Lý Nhân Viên
            </h1>
            <p className="text-gray-600 text-lg">Tạo và phân quyền người dùng vai trò Nhân Viên</p>
          </div>
          <button onClick={()=>setShow(true)} className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all font-semibold">Thêm Nhân Viên</button>
        </div>

        {error && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">{error}</div>}

        {loading ? (<div>Đang tải...</div>) : (
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-auto">
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4">
              <h2 className="text-xl font-bold text-white">Danh Sách Nhân Viên</h2>
            </div>
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Thao tác</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 text-sm">
                {rows.map(u => (
                  <tr key={u.id}>
                    <td className="px-6 py-3">{u.email}</td>
                    <td className="px-6 py-3">{u.is_active ? 'Hoạt động' : 'Khoá'}</td>
                    <td className="px-6 py-3 text-right space-x-2">
                      <button onClick={()=>toggleActive(u.id, !u.is_active)} className="px-3 py-1 border rounded">{u.is_active ? 'Khoá' : 'Mở'}</button>
                      <button onClick={()=>setRole(u.id,'DOCTOR')} className="px-3 py-1 border rounded">Chuyển thành Bác sĩ</button>
                    </td>
                  </tr>
                ))}
                {!rows.length && (<tr><td colSpan={3} className="px-6 py-6 text-center text-gray-500">Chưa có nhân viên</td></tr>)}
              </tbody>
            </table>
          </div>
        )}

        {show && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-lg border border-gray-100">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">Thêm Nhân Viên</h2>
              <form onSubmit={createStaff} className="space-y-3">
                <input value={form.name} onChange={e=>setForm({...form, name: e.target.value})} className="w-full border rounded px-3 py-2" placeholder="Họ tên" required />
                <input type="email" value={form.email} onChange={e=>setForm({...form, email: e.target.value})} className="w-full border rounded px-3 py-2" placeholder="Email" required />
                <input type="password" value={form.password} onChange={e=>setForm({...form, password: e.target.value})} className="w-full border rounded px-3 py-2" placeholder="Mật khẩu" required />
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={()=>setShow(false)} className="px-4 py-2 border rounded">Hủy</button>
                  <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Lưu</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
  )
}

export default AdminStaff


