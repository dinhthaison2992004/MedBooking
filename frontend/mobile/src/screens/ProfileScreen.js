// Màn hình Profile - Medical Style với thông tin bệnh nhân đầy đủ
import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Pressable,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { Picker } from '@react-native-picker/picker'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../hooks/useAuth'
import { patientService } from '../services/api'

const ProfileScreen = () => {
  const { user, logout } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [profileData, setProfileData] = useState(null)
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    dob: '',
    gender: '',
    phone: '',
    address: '',
  })

  // Load profile khi component mount
  useEffect(() => {
    loadProfile()
  }, [])

  const loadProfile = async () => {
    try {
      setIsLoading(true)
      const data = await patientService.getProfile()
      setProfileData(data)
      
      // Set form data từ API
      setFormData({
        full_name: data.profile?.full_name || '',
        email: data.profile?.email || user?.email || '',
        dob: data.profile?.dob ? data.profile.dob.split('T')[0] : '', // Format YYYY-MM-DD cho date input
        gender: data.profile?.gender || '',
        phone: data.profile?.phone || '',
        address: data.profile?.address || '',
      })
    } catch (error) {
      console.error('Load profile error:', error)
      Alert.alert('Lỗi', 'Không thể tải thông tin cá nhân')
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (field, value) => {
    setFormData({
      ...formData,
      [field]: value,
    })
  }

  const handleSubmit = async () => {
    if (!formData.full_name) {
      Alert.alert('Lỗi', 'Vui lòng nhập họ tên')
      return
    }

    setIsSaving(true)
    try {
      await patientService.updateProfile(formData)
      await loadProfile() // Reload data
      Alert.alert('Thành công', 'Cập nhật thông tin thành công!')
      setIsEditing(false)
    } catch (error) {
      console.error('Update profile error:', error)
      Alert.alert('Lỗi', error.response?.data?.message || 'Không thể cập nhật thông tin')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    // Reset form về dữ liệu ban đầu
    setFormData({
      full_name: profileData?.profile?.full_name || '',
      email: profileData?.profile?.email || user?.email || '',
      dob: profileData?.profile?.dob ? profileData.profile.dob.split('T')[0] : '',
      gender: profileData?.profile?.gender || '',
      phone: profileData?.profile?.phone || '',
      address: profileData?.profile?.address || '',
    })
    setIsEditing(false)
  }

  const handleLogout = () => {
    console.log('🔴 Logout button pressed!')
    
    // Simple logout without Alert first
    try {
      console.log('🚪 Starting logout...')
      setIsLoggingOut(true)
      
      // Call logout function
      logout().then(() => {
        console.log('✅ Logout completed')
        setIsLoggingOut(false)
      }).catch((error) => {
        console.error('❌ Logout error:', error)
        setIsLoggingOut(false)
      })
      
    } catch (error) {
      console.error('❌ Logout error:', error)
      setIsLoggingOut(false)
    }
  }

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    )
  }

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={{ flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={['#2563eb', '#1d4ed8']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.avatarContainer}>
            <Ionicons name="person" size={32} color="white" />
          </View>
          <Text style={styles.headerTitle}>Hồ Sơ Cá Nhân</Text>
          <Text style={styles.headerSubtitle}>Quản lý thông tin của bạn</Text>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        {isEditing ? (
          // FORM CHỈNH SỬA
          <View style={styles.formContainer}>
            {/* Họ tên */}
            <View style={styles.inputContainer}>
              <Ionicons name="person" size={20} color="#6b7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Họ và tên *"
                placeholderTextColor="#9ca3af"
                value={formData.full_name}
                onChangeText={(value) => handleChange('full_name', value)}
                autoCapitalize="words"
              />
            </View>

            {/* Email */}
            <View style={styles.inputContainer}>
              <Ionicons name="mail" size={20} color="#6b7280" style={styles.inputIcon} />
              <TextInput
                style={[styles.input, styles.inputDisabled]}
                placeholder="Email"
                placeholderTextColor="#9ca3af"
                value={formData.email}
                editable={false}
              />
            </View>

            {/* Ngày sinh */}
            <View style={styles.inputContainer}>
              <Ionicons name="calendar" size={20} color="#6b7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Ngày sinh (YYYY-MM-DD)"
                placeholderTextColor="#9ca3af"
                value={formData.dob}
                onChangeText={(value) => handleChange('dob', value)}
              />
            </View>

            {/* Giới tính */}
            <View style={styles.inputContainer}>
              <Ionicons name="male-female" size={20} color="#6b7280" style={styles.inputIcon} />
              <Picker
                selectedValue={formData.gender}
                style={styles.picker}
                onValueChange={(value) => handleChange('gender', value)}
              >
                <Picker.Item label="Chọn giới tính" value="" />
                <Picker.Item label="Nam" value="MALE" />
                <Picker.Item label="Nữ" value="FEMALE" />
                <Picker.Item label="Khác" value="OTHER" />
              </Picker>
            </View>

            {/* Số điện thoại */}
            <View style={styles.inputContainer}>
              <Ionicons name="call" size={20} color="#6b7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Số điện thoại"
                placeholderTextColor="#9ca3af"
                value={formData.phone}
                onChangeText={(value) => handleChange('phone', value)}
                keyboardType="phone-pad"
              />
            </View>

            {/* Địa chỉ */}
            <View style={styles.inputContainer}>
              <Ionicons name="location" size={20} color="#6b7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Địa chỉ"
                placeholderTextColor="#9ca3af"
                value={formData.address}
                onChangeText={(value) => handleChange('address', value)}
                autoCapitalize="words"
              />
            </View>

            {/* Nút Save/Cancel */}
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={handleCancel}
              >
                <Text style={styles.cancelButtonText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
                onPress={handleSubmit}
                disabled={isSaving}
              >
                <Text style={styles.saveButtonText}>
                  {isSaving ? 'Đang lưu...' : 'Lưu'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          // HIỂN THỊ THÔNG TIN
          <View style={styles.profileInfo}>
            <InfoItem 
              icon="person" 
              label="Họ tên" 
              value={profileData?.profile?.full_name || 'Chưa cập nhật'} 
            />
            <InfoItem 
              icon="mail" 
              label="Email" 
              value={profileData?.profile?.email || user?.email || 'Chưa cập nhật'} 
            />
            <InfoItem 
              icon="calendar" 
              label="Ngày sinh" 
              value={
                profileData?.profile?.dob 
                  ? new Date(profileData.profile.dob).toLocaleDateString('vi-VN', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })
                  : 'Chưa cập nhật'
              } 
            />
            <InfoItem 
              icon="male-female" 
              label="Giới tính" 
              value={
                profileData?.profile?.gender === 'MALE' ? 'Nam' :
                profileData?.profile?.gender === 'FEMALE' ? 'Nữ' :
                profileData?.profile?.gender === 'OTHER' ? 'Khác' :
                'Chưa cập nhật'
              } 
            />
            <InfoItem 
              icon="call" 
              label="Số điện thoại" 
              value={profileData?.profile?.phone || 'Chưa cập nhật'} 
            />
            <InfoItem 
              icon="location" 
              label="Địa chỉ" 
              value={profileData?.profile?.address || 'Chưa cập nhật'} 
            />

            <TouchableOpacity
              style={styles.editButton}
              onPress={() => setIsEditing(true)}
            >
              <Ionicons name="create" size={20} color="white" />
              <Text style={styles.editButtonText}>Chỉnh Sửa</Text>
            </TouchableOpacity>
          </View>
        )}

        <Pressable
          style={({ pressed }) => [
            styles.logoutButton, 
            isLoggingOut && styles.logoutButtonDisabled,
            pressed && { opacity: 0.7 }
          ]}
          onPress={handleLogout}
          disabled={isLoggingOut}
        >
          {isLoggingOut ? (
            <ActivityIndicator size="small" color="#dc2626" />
          ) : (
            <Ionicons name="log-out" size={20} color="#dc2626" />
          )}
          <Text style={styles.logoutButtonText}>
            {isLoggingOut ? 'Đang đăng xuất...' : 'Đăng Xuất'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  )
}

// Component con để hiển thị thông tin
const InfoItem = ({ icon, label, value }) => (
  <View style={styles.infoItem}>
    <Ionicons name={icon} size={24} color="#6b7280" />
    <View style={styles.infoContent}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  </View>
)

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  header: {
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  headerContent: {
    alignItems: 'center',
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#dbeafe',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  formContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    height: 50,
    fontSize: 16,
    color: '#1f2937',
  },
  inputDisabled: {
    backgroundColor: '#f3f4f6',
    color: '#6b7280',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  picker: {
    flex: 1,
    height: 50,
    color: '#1f2937',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginRight: 8,
  },
  cancelButtonText: {
    color: '#6b7280',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginLeft: 8,
  },
  saveButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  profileInfo: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  infoContent: {
    marginLeft: 16,
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    color: '#1f2937',
    fontWeight: '500',
  },
  editButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 20,
  },
  editButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  logoutButton: {
    backgroundColor: 'white',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#dc2626',
  },
  logoutButtonDisabled: {
    opacity: 0.6,
    borderColor: '#9ca3af',
  },
  logoutButtonText: {
    color: '#dc2626',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
})

export default ProfileScreen
