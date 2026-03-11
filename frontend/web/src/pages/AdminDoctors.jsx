// pages/AdminDoctors.jsx
import React, { useState, useEffect } from 'react';
import { adminService } from '../services/adminApi';
import { UserPlus, Edit, Trash2, Search, CalendarClock } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
    phone: '',
    gender: 'MALE',
    dob: '',
    specialty_id: '',
    department_id: '',
    license_no: '',
    bio: '',
    avatar_url: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [doctorsData, depsData, specsData] = await Promise.all([
        adminService.getDoctors(),
        adminService.getDepartments(),
        adminService.getSpecialties()
      ]);
      setDoctors(doctorsData);
      setDepartments(depsData);
      setSpecialties(specsData);
    } catch (err) {
      toast.error('Không thể tải dữ liệu');
      console.error('Load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAvatarFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const res = await adminService.uploadImage(file)
      // Build absolute URL so input type won't reject and image loads cross-origin
      const apiBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
      const origin = apiBase.replace(/\/?api\/?$/, '')
      const absoluteUrl = /^https?:/i.test(res.url) ? res.url : `${origin}${res.url}`
      setFormData(prev => ({ ...prev, avatar_url: absoluteUrl }))
      toast.success('Tải ảnh thành công')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Tải ảnh thất bại')
    }
  }

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    try {
      // Prepare data - convert empty strings to null/undefined
      const doctorData = {
        ...formData,
        specialty_id: formData.specialty_id || undefined,
        department_id: formData.department_id || undefined,
        license_no: formData.license_no || undefined,
        bio: formData.bio || undefined,
        phone: formData.phone || undefined,
        dob: formData.dob || undefined,
        avatar_url: formData.avatar_url || undefined
      };
      
      console.log('Sending doctor data:', doctorData);
      await adminService.createDoctor(doctorData);
      toast.success('Thêm bác sĩ thành công!');
      setShowAddModal(false);
      resetForm();
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra');
      console.error('Add doctor error:', err);
    }
  };

  const handleEditDoctor = (doctor) => {
    setEditingDoctor(doctor);
    setFormData({
      specialty_id: doctor.specialty_id || '',
      department_id: doctor.department_id || '',
      license_no: doctor.license_no || '',
      bio: doctor.bio || '',
      avatar_url: doctor.Profile?.avatar_url || ''
    });
    setShowEditModal(true);
  };

  const handleUpdateDoctor = async (e) => {
    e.preventDefault();
    try {
      await adminService.updateDoctor(editingDoctor.id, formData);
      toast.success('Cập nhật bác sĩ thành công!');
      setShowEditModal(false);
      setEditingDoctor(null);
      resetForm();
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra');
      console.error('Update doctor error:', err);
    }
  };

  const handleDeleteDoctor = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa bác sĩ này?')) {
      try {
        await adminService.deleteDoctor(id);
        toast.success('Xóa bác sĩ thành công!');
        loadData();
      } catch (err) {
        toast.error(err.response?.data?.message || 'Có lỗi xảy ra');
        console.error('Delete doctor error:', err);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      email: '',
      password: '',
      full_name: '',
      phone: '',
      gender: 'MALE',
      dob: '',
      specialty_id: '',
      department_id: '',
      license_no: '',
      bio: '',
      avatar_url: ''
    });
  };

  const openScheduleEditor = (doctor) => {
    setEditingDoctor(doctor);
    setShowScheduleModal(true);
  };

  const filteredDoctors = doctors.filter(doctor => {
    const searchLower = searchTerm.toLowerCase();
    return (
      doctor.Profile?.full_name?.toLowerCase().includes(searchLower) ||
      doctor.Profile?.phone?.toLowerCase().includes(searchLower) ||
      doctor.license_no?.toLowerCase().includes(searchLower)
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 p-6">
        {/* Header */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
              Quản Lý Bác Sĩ
            </h1>
            <p className="text-gray-600 text-lg">Quản lý thông tin bác sĩ trong hệ thống</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-xl hover:from-blue-700 hover:to-purple-700 flex items-center shadow-lg hover:shadow-xl transition-all font-semibold"
          >
            <UserPlus className="w-5 h-5 mr-2" />
            Thêm Bác Sĩ Mới
          </button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Tìm kiếm bác sĩ (tên, SĐT, số giấy phép)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Doctors Table */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4">
            <h2 className="text-xl font-bold text-white">Danh Sách Bác Sĩ</h2>
          </div>
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tên Bác Sĩ</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Số Điện Thoại</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Chuyên Khoa</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Khoa</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Số Giấy Phép</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredDoctors.map((doctor) => (
                <tr key={doctor.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{doctor.Profile?.full_name || 'N/A'}</div>
                    <div className="text-sm text-gray-500">{doctor.Profile?.gender}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {doctor.Profile?.phone || 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded-full">
                      {doctor.Specialty?.name || 'N/A'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                      {doctor.Department?.name || 'N/A'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {doctor.license_no || 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => handleEditDoctor(doctor)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      <Edit className="w-5 h-5" />
                    </button>
                    <a
                      href={`/admin/doctors/${doctor.id}/schedule`}
                      className="text-purple-600 hover:text-purple-900 mr-3"
                      title="Chỉnh lịch bác sĩ"
                    >
                      <CalendarClock className="w-5 h-5" />
                    </a>
                    <button
                      onClick={() => handleDeleteDoctor(doctor.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredDoctors.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">Không tìm thấy bác sĩ nào</p>
            </div>
          )}
        </div>

        {/* Add Doctor Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-gray-100">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">Thêm Bác Sĩ Mới</h2>
              <form onSubmit={handleAddDoctor}>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mật Khẩu *</label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Họ Tên *</label>
                    <input
                      type="text"
                      name="full_name"
                      value={formData.full_name}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Số Điện Thoại</label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Giới Tính</label>
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="MALE">Nam</option>
                      <option value="FEMALE">Nữ</option>
                      <option value="OTHER">Khác</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ngày Sinh</label>
                    <input
                      type="date"
                      name="dob"
                      value={formData.dob}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Số Giấy Phép</label>
                    <input
                      type="text"
                      name="license_no"
                      value={formData.license_no}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Chuyên Khoa</label>
                    <select
                      name="specialty_id"
                      value={formData.specialty_id}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Chọn chuyên khoa --</option>
                      {specialties.map(spec => (
                        <option key={spec.id} value={spec.id}>{spec.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Khoa</label>
                    <select
                      name="department_id"
                      value={formData.department_id}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Chọn khoa --</option>
                      {departments.map(dept => (
                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ảnh bác sĩ (URL)</label>
                    <input
                      type="text"
                      name="avatar_url"
                      value={formData.avatar_url}
                      onChange={handleInputChange}
                      placeholder="https://... ảnh bác sĩ"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="mt-2 flex items-center gap-3">
                      <input type="file" accept="image/*" onChange={handleAvatarFile} />
                      {formData.avatar_url && (
                        <img src={formData.avatar_url} alt="preview" className="h-12 w-12 rounded-full object-cover border" />
                      )}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tiểu Sử</label>
                    <textarea
                      name="bio"
                      value={formData.bio}
                      onChange={handleInputChange}
                      rows="3"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div className="mt-6 flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => { setShowAddModal(false); resetForm(); }}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Thêm Bác Sĩ
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Doctor Modal */}
        {showEditModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-2xl border border-gray-100">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-6">Chỉnh Sửa Bác Sĩ</h2>
              <form onSubmit={handleUpdateDoctor}>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Số Giấy Phép</label>
                    <input
                      type="text"
                      name="license_no"
                      value={formData.license_no}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Chuyên Khoa</label>
                    <select
                      name="specialty_id"
                      value={formData.specialty_id}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Chọn chuyên khoa --</option>
                      {specialties.map(spec => (
                        <option key={spec.id} value={spec.id}>{spec.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Khoa</label>
                    <select
                      name="department_id"
                      value={formData.department_id}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- Chọn khoa --</option>
                      {departments.map(dept => (
                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ảnh bác sĩ (URL)</label>
                    <input
                      type="text"
                      name="avatar_url"
                      value={formData.avatar_url}
                      onChange={handleInputChange}
                      placeholder="https://... ảnh bác sĩ"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="mt-2 flex items-center gap-3">
                      <input type="file" accept="image/*" onChange={handleAvatarFile} />
                      {formData.avatar_url && (
                        <img src={formData.avatar_url} alt="preview" className="h-12 w-12 rounded-full object-cover border" />
                      )}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tiểu Sử</label>
                    <textarea
                      name="bio"
                      value={formData.bio}
                      onChange={handleInputChange}
                      rows="3"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div className="mt-6 flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => { setShowEditModal(false); setEditingDoctor(null); resetForm(); }}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Cập Nhật
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Schedule Editor Modal */}
        {showScheduleModal && (
          <ScheduleEditorModal
            doctor={editingDoctor}
            onClose={() => { setShowScheduleModal(false); setEditingDoctor(null); }}
          />
        )}
    </div>
  );
};

export default AdminDoctors;

// Schedule Editor Modal
const ScheduleEditorModal = ({ doctor, onClose }) => {
  const [rooms, setRooms] = React.useState([])
  const [weekDates, setWeekDates] = React.useState([]) // array of YYYY-MM-DD
  // default times based on current time
  const now = new Date()
  const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
  const defaultStart = `${pad(now.getHours())}:${pad(now.getMinutes())}`
  const defaultEnd = (() => {
    const end = new Date(now)
    end.setHours(17, 0, 0, 0)
    if (now < end) return '17:00'
    const plus1 = new Date(now.getTime() + 60*60000)
    return `${pad(plus1.getHours())}:${pad(plus1.getMinutes())}`
  })()
  const [startTime, setStartTime] = React.useState(defaultStart)
  const [endTime, setEndTime] = React.useState(defaultEnd)
  const [slotMinutes, setSlotMinutes] = React.useState(60)
  const [capacity, setCapacity] = React.useState(5)
  const [roomId, setRoomId] = React.useState('')
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    const load = async () => {
      try {
        const r = await adminService.getRooms()
        setRooms(r)
      } catch {}
    }
    load()
  }, [])

  const handleToggleDate = (date) => {
    setWeekDates(prev => prev.includes(date) ? prev.filter(d => d !== date) : [...prev, date])
  }

  const datesFromToday = () => {
    const base = new Date()
    const arr = []
    for (let i=0;i<7;i++) {
      const d = new Date(base)
      d.setDate(base.getDate() + i)
      arr.push(d.toISOString().split('T')[0])
    }
    return arr
  }

  const slotsPreview = () => {
    const out = []
    const start = new Date(`2000-01-01 ${startTime}`)
    const end = new Date(`2000-01-01 ${endTime}`)
    let cur = new Date(start)
    while (cur < end) {
      const s = new Date(cur)
      const e = new Date(cur.getTime() + slotMinutes*60000)
      if (e > end) break
      out.push(`${s.toTimeString().slice(0,5)} - ${e.toTimeString().slice(0,5)}`)
      cur = e
    }
    return out
  }

  const handleSave = async () => {
    if (!roomId) return
    if (weekDates.length < 6) {
      if (!confirm('Bạn chọn nghỉ quá 1 ngày, tiếp tục?')) return
    }
    setSaving(true)
    try {
      await adminService.createDoctorScheduleWeek(doctor.id, {
        weekDates,
        start_time: startTime,
        end_time: endTime,
        slot_minutes: slotMinutes,
        capacity,
        room_id: roomId
      })
      onClose()
    } catch (e) {
      alert(e.response?.data?.message || 'Lưu lịch thất bại')
    } finally {
      setSaving(false)
    }
  }

  const week = datesFromToday()

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-4">Chỉnh lịch làm của bác sĩ: {doctor?.Profile?.full_name}</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phòng</label>
            <select value={roomId} onChange={e=>setRoomId(e.target.value)} className="w-full border rounded px-3 py-2">
              <option value="">-- Chọn phòng --</option>
              {rooms.map(r=> <option key={r.id} value={r.id}>{r.name || r.code}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bắt đầu</label>
            <input type="time" value={startTime} onChange={e=>setStartTime(e.target.value)} className="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Kết thúc</label>
            <input type="time" value={endTime} onChange={e=>setEndTime(e.target.value)} className="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phút/slot</label>
            <input type="number" min={10} step={5} value={slotMinutes} onChange={e=>setSlotMinutes(Number(e.target.value))} className="w-full border rounded px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Sức chứa/slot</label>
            <input type="number" min={1} value={capacity} onChange={e=>setCapacity(Number(e.target.value))} className="w-full border rounded px-3 py-2" />
          </div>
        </div>

        <div className="mb-4">
          <p className="font-medium mb-2">Chọn ngày trong tuần tới (nghỉ tối đa 1 ngày)</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {week.map(d => (
              <label key={d} className={`border rounded px-3 py-2 cursor-pointer ${weekDates.includes(d) ? 'bg-blue-50 border-blue-400' : ''}`}>
                <input type="checkbox" className="mr-2" checked={weekDates.includes(d)} onChange={()=>handleToggleDate(d)} />
                {d}
              </label>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <p className="font-medium mb-2">Xem trước các khung giờ</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
            {slotsPreview().map((s, i) => (
              <span key={i} className="px-2 py-1 border rounded bg-gray-50">{s}</span>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 border rounded">Hủy</button>
          <button disabled={saving} onClick={handleSave} className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50">{saving ? 'Đang lưu...' : 'Lưu lịch tuần'}</button>
        </div>
      </div>
    </div>
  )
}

