// Các trang chính (Home, ProductList, UserProfile,…)
import React, { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth.jsx'
import { authService, departmentService, specialtyService } from '../services/api'
import { User, Mail, Phone, MapPin, Edit, Save, X, Calendar, Users, Shield, Sparkles, CheckCircle, Stethoscope, Award, Building, FileText, Image as ImageIcon } from 'lucide-react'
import toast from 'react-hot-toast'

const UserProfile = () => {
  const { user, updateProfile } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [profile, setProfile] = useState(null)
  const [departments, setDepartments] = useState([])
  const [specialties, setSpecialties] = useState([])
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    gender: '',
    dob: '',
    specialty_id: '',
    department_id: '',
    license_no: '',
    bio: '',
  })
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingProfile, setIsLoadingProfile] = useState(true)

  const isDoctor = user?.role === 'DOCTOR'

  // Fetch full profile data on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Load departments and specialties if doctor
        if (isDoctor) {
          const [deptData, specData] = await Promise.all([
            departmentService.getAllDepartments(),
            specialtyService.getAll()
          ])
          setDepartments(deptData || [])
          setSpecialties(specData || [])
        }

        const profileData = await authService.getProfile()
        setProfile(profileData)
        setFormData({
          name: profileData?.full_name || user?.name || '',
          email: profileData?.email || user?.email || '',
          phone: profileData?.phone || user?.phone || '',
          address: profileData?.address || user?.address || '',
          gender: profileData?.gender || '',
          dob: profileData?.dob || '',
          specialty_id: profileData?.doctor?.specialty_id || '',
          department_id: profileData?.doctor?.department_id || '',
          license_no: profileData?.doctor?.license_no || '',
          bio: profileData?.doctor?.bio || '',
        })
      } catch (error) {
        console.error('Failed to fetch profile:', error)
      } finally {
        setIsLoadingProfile(false)
      }
    }
    if (user) {
      fetchData()
    }
  }, [user, isDoctor])

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const updateData = {
        full_name: formData.name,
        email: formData.email,
        phone: formData.phone,
        address: formData.address,
        gender: formData.gender || null,
        dob: formData.dob || null,
      }

      // Add doctor-specific fields
      if (isDoctor) {
        updateData.specialty_id = formData.specialty_id || null
        updateData.department_id = formData.department_id || null
        updateData.license_no = formData.license_no || null
        updateData.bio = formData.bio || null
      }

      const updatedProfile = await updateProfile(updateData)
      setProfile(updatedProfile)
      const refreshedProfile = await authService.getProfile()
      setProfile(refreshedProfile)
      toast.success('Cập nhật hồ sơ thành công!')
      setIsEditing(false)
    } catch (error) {
      toast.error(error.message || 'Không thể cập nhật hồ sơ')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    setFormData({
      name: profile?.full_name || user?.name || '',
      email: profile?.email || user?.email || '',
      phone: profile?.phone || user?.phone || '',
      address: profile?.address || user?.address || '',
      gender: profile?.gender || '',
      dob: profile?.dob || '',
      specialty_id: profile?.doctor?.specialty_id || '',
      department_id: profile?.doctor?.department_id || '',
      license_no: profile?.doctor?.license_no || '',
      bio: profile?.doctor?.bio || '',
    })
    setIsEditing(false)
  }

  const getAvatarUrl = () => {
    if (profile?.avatar_url) {
      if (profile.avatar_url.startsWith('http')) {
        return profile.avatar_url
      }
      return `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}${profile.avatar_url}`
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.full_name || user?.name || 'User')}&background=0ea5e9&color=fff&size=200&bold=true`
  }

  if (!user || isLoadingProfile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          {isLoadingProfile ? (
            <>
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600 text-lg">Đang tải hồ sơ...</p>
            </>
          ) : (
            <>
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="h-8 w-8 text-gray-400" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Vui lòng đăng nhập</h2>
              <p className="text-gray-600">Bạn cần đăng nhập để xem hồ sơ</p>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 via-white to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Header Card */}
        <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50 mb-8">
          <div className={`px-8 py-10 relative overflow-hidden ${isDoctor ? 'bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600' : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600'}`}>
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>
            
            <div className="relative z-10 flex items-center justify-between flex-wrap gap-6">
              <div className="flex items-center gap-6">
                {/* Avatar */}
                <div className="relative">
                  <div className="w-28 h-28 rounded-full border-4 border-white shadow-xl overflow-hidden bg-gradient-to-br from-blue-400 to-purple-400">
                    <img
                      src={getAvatarUrl()}
                      alt={profile?.full_name || user?.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.full_name || user?.name || 'User')}&background=0ea5e9&color=fff&size=200&bold=true`
                      }}
                    />
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-green-500 border-4 border-white rounded-full p-1.5">
                    <CheckCircle className="h-5 w-5 text-white" />
                  </div>
                </div>
                
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <h1 className="text-3xl font-bold text-white">
                      {profile?.full_name || user?.name || 'Người dùng'}
                    </h1>
                    {isDoctor && (
                      <div className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full flex items-center">
                        <Stethoscope className="h-4 w-4 text-white mr-1" />
                        <span className="text-white text-sm font-semibold">Bác sĩ</span>
                      </div>
                    )}
                  </div>
                  <p className="text-blue-100 text-lg flex items-center">
                    <Mail className="h-4 w-4 mr-2" />
                    {profile?.email || user?.email || 'Chưa có email'}
                  </p>
                  {isDoctor && profile?.doctor?.specialty && (
                    <p className="text-blue-100 text-sm mt-1 flex items-center">
                      <Award className="h-3 w-3 mr-1" />
                      {profile.doctor.specialty.name}
                    </p>
                  )}
                </div>
              </div>
              
              {!isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="bg-white text-blue-600 px-6 py-3 rounded-xl hover:bg-gray-50 transition-all font-semibold flex items-center shadow-lg hover:shadow-xl transform hover:scale-105"
                >
                  <Edit className="h-5 w-5 mr-2" />
                  Chỉnh sửa hồ sơ
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Profile Content */}
        <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50">
          <div className="p-8">
            {isEditing ? (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2 flex items-center">
                    <Sparkles className="h-6 w-6 mr-2 text-blue-600" />
                    Chỉnh sửa thông tin
                  </h2>
                  <p className="text-gray-600">Cập nhật thông tin cá nhân của bạn</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label htmlFor="name" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                      <User className="h-4 w-4 mr-2 text-blue-600" />
                      Họ và tên
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                      required
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                      <Mail className="h-4 w-4 mr-2 text-blue-600" />
                      Email
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                      required
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="phone" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                      <Phone className="h-4 w-4 mr-2 text-blue-600" />
                      Số điện thoại
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                    />
                  </div>
                  
                  <div className="md:col-span-2">
                    <label htmlFor="address" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                      <MapPin className="h-4 w-4 mr-2 text-blue-600" />
                      Địa chỉ
                    </label>
                    <input
                      type="text"
                      id="address"
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="gender" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                      <Users className="h-4 w-4 mr-2 text-blue-600" />
                      Giới tính
                    </label>
                    <select
                      id="gender"
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                    >
                      <option value="">Chọn giới tính</option>
                      <option value="MALE">Nam</option>
                      <option value="FEMALE">Nữ</option>
                      <option value="OTHER">Khác</option>
                    </select>
                  </div>
                  
                  <div>
                    <label htmlFor="dob" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                      <Calendar className="h-4 w-4 mr-2 text-blue-600" />
                      Ngày sinh
                    </label>
                    <input
                      type="date"
                      id="dob"
                      name="dob"
                      value={formData.dob}
                      onChange={handleChange}
                      max={new Date().toISOString().split('T')[0]}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                    />
                  </div>

                  {/* Doctor-specific fields */}
                  {isDoctor && (
                    <>
                      <div>
                        <label htmlFor="specialty_id" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                          <Award className="h-4 w-4 mr-2 text-green-600" />
                          Chuyên khoa
                        </label>
                        <select
                          id="specialty_id"
                          name="specialty_id"
                          value={formData.specialty_id}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all bg-white"
                        >
                          <option value="">Chọn chuyên khoa</option>
                          {specialties.map((spec) => (
                            <option key={spec.id} value={spec.id}>
                              {spec.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="department_id" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                          <Building className="h-4 w-4 mr-2 text-green-600" />
                          Khoa
                        </label>
                        <select
                          id="department_id"
                          name="department_id"
                          value={formData.department_id}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all bg-white"
                        >
                          <option value="">Chọn khoa</option>
                          {departments.map((dept) => (
                            <option key={dept.id} value={dept.id}>
                              {dept.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="license_no" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                          <FileText className="h-4 w-4 mr-2 text-green-600" />
                          Số chứng chỉ hành nghề
                        </label>
                        <input
                          type="text"
                          id="license_no"
                          name="license_no"
                          value={formData.license_no}
                          onChange={handleChange}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all bg-white"
                          placeholder="Nhập số chứng chỉ"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label htmlFor="bio" className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                          <Stethoscope className="h-4 w-4 mr-2 text-green-600" />
                          Giới thiệu
                        </label>
                        <textarea
                          id="bio"
                          name="bio"
                          value={formData.bio}
                          onChange={handleChange}
                          rows={4}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all bg-white"
                          placeholder="Giới thiệu về bản thân..."
                        />
                      </div>
                    </>
                  )}
                </div>
                
                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-6 py-3 border-2 border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 transition-all font-semibold flex items-center"
                  >
                    <X className="h-5 w-5 mr-2" />
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl hover:from-blue-700 hover:to-purple-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center"
                  >
                    <Save className="h-5 w-5 mr-2" />
                    {isLoading ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2 flex items-center">
                    <Shield className="h-6 w-6 mr-2 text-blue-600" />
                    Thông tin cá nhân
                  </h2>
                  <p className="text-gray-600">Xem và quản lý thông tin hồ sơ của bạn</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 border-2 border-blue-100 hover:shadow-lg transition-all">
                    <div className="flex items-start">
                      <div className="bg-blue-600 p-3 rounded-xl mr-4">
                        <User className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-600 mb-1">Họ và tên</p>
                        <p className="text-lg font-bold text-gray-900">
                          {profile?.full_name || user?.name || 'Chưa cập nhật'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-6 border-2 border-purple-100 hover:shadow-lg transition-all">
                    <div className="flex items-start">
                      <div className="bg-purple-600 p-3 rounded-xl mr-4">
                        <Mail className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-600 mb-1">Email</p>
                        <p className="text-lg font-bold text-gray-900">
                          {profile?.email || user?.email || 'Chưa cập nhật'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6 border-2 border-green-100 hover:shadow-lg transition-all">
                    <div className="flex items-start">
                      <div className="bg-green-600 p-3 rounded-xl mr-4">
                        <Phone className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-600 mb-1">Số điện thoại</p>
                        <p className="text-lg font-bold text-gray-900">
                          {profile?.phone || user?.phone || 'Chưa cập nhật'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-2xl p-6 border-2 border-orange-100 hover:shadow-lg transition-all">
                    <div className="flex items-start">
                      <div className="bg-orange-600 p-3 rounded-xl mr-4">
                        <MapPin className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-600 mb-1">Địa chỉ</p>
                        <p className="text-lg font-bold text-gray-900">
                          {profile?.address || user?.address || 'Chưa cập nhật'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-pink-50 to-pink-100 rounded-2xl p-6 border-2 border-pink-100 hover:shadow-lg transition-all">
                    <div className="flex items-start">
                      <div className="bg-pink-600 p-3 rounded-xl mr-4">
                        <Users className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-600 mb-1">Giới tính</p>
                        <p className="text-lg font-bold text-gray-900">
                          {profile?.gender 
                            ? profile.gender === 'MALE' ? 'Nam' 
                              : profile.gender === 'FEMALE' ? 'Nữ' 
                              : 'Khác'
                            : 'Chưa cập nhật'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-2xl p-6 border-2 border-indigo-100 hover:shadow-lg transition-all">
                    <div className="flex items-start">
                      <div className="bg-indigo-600 p-3 rounded-xl mr-4">
                        <Calendar className="h-6 w-6 text-white" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-600 mb-1">Ngày sinh</p>
                        <p className="text-lg font-bold text-gray-900">
                          {profile?.dob 
                            ? new Date(profile.dob).toLocaleDateString('vi-VN', { 
                                year: 'numeric', 
                                month: 'long', 
                                day: 'numeric' 
                              })
                            : 'Chưa cập nhật'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Doctor-specific fields */}
                  {isDoctor && profile?.doctor && (
                    <>
                      {profile.doctor.specialty && (
                        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-2xl p-6 border-2 border-emerald-100 hover:shadow-lg transition-all">
                          <div className="flex items-start">
                            <div className="bg-emerald-600 p-3 rounded-xl mr-4">
                              <Award className="h-6 w-6 text-white" />
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-semibold text-gray-600 mb-1">Chuyên khoa</p>
                              <p className="text-lg font-bold text-gray-900">
                                {profile.doctor.specialty.name || 'Chưa cập nhật'}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {profile.doctor.department && (
                        <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-2xl p-6 border-2 border-teal-100 hover:shadow-lg transition-all">
                          <div className="flex items-start">
                            <div className="bg-teal-600 p-3 rounded-xl mr-4">
                              <Building className="h-6 w-6 text-white" />
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-semibold text-gray-600 mb-1">Khoa</p>
                              <p className="text-lg font-bold text-gray-900">
                                {profile.doctor.department.name || 'Chưa cập nhật'}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {profile.doctor.license_no && (
                        <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 rounded-2xl p-6 border-2 border-cyan-100 hover:shadow-lg transition-all">
                          <div className="flex items-start">
                            <div className="bg-cyan-600 p-3 rounded-xl mr-4">
                              <FileText className="h-6 w-6 text-white" />
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-semibold text-gray-600 mb-1">Số chứng chỉ hành nghề</p>
                              <p className="text-lg font-bold text-gray-900">
                                {profile.doctor.license_no}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {profile.doctor.bio && (
                        <div className="md:col-span-2 bg-gradient-to-br from-violet-50 to-violet-100 rounded-2xl p-6 border-2 border-violet-100 hover:shadow-lg transition-all">
                          <div className="flex items-start">
                            <div className="bg-violet-600 p-3 rounded-xl mr-4">
                              <Stethoscope className="h-6 w-6 text-white" />
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-semibold text-gray-600 mb-2">Giới thiệu</p>
                              <p className="text-base text-gray-900 leading-relaxed">
                                {profile.doctor.bio}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default UserProfile
