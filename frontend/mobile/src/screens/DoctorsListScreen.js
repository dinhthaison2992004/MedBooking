// Màn hình Danh sách Bác sĩ - Cải thiện với lọc khoa, ngày, giờ
import React, { useEffect, useState, useMemo } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  FlatList,
  ActivityIndicator,
  Image,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import api, { getImageUrl } from '../services/api'

const DoctorsListScreen = ({ navigation }) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [loading, setLoading] = useState(false)
  const [doctors, setDoctors] = useState([])
  const [departments, setDepartments] = useState([])
  const [departmentsLoading, setDepartmentsLoading] = useState(true)
  const [showDepartmentModal, setShowDepartmentModal] = useState(false)
  const [showDateModal, setShowDateModal] = useState(false)
  const [showTimeModal, setShowTimeModal] = useState(false)

  // Load danh sách khoa
  useEffect(() => {
    const loadDepartments = async () => {
      try {
        setDepartmentsLoading(true)
        const res = await api.get('/departments')
        const list = Array.isArray(res.data) ? res.data : []
        setDepartments(list)
      } catch (e) {
        console.error('Error loading departments:', e.message)
      } finally {
        setDepartmentsLoading(false)
      }
    }
    loadDepartments()
  }, [])

  // Load danh sách bác sĩ với filters
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const params = {}
        
        // Chỉ filter theo date/time khi cả hai đều có giá trị (giống web)
        if (selectedDate && selectedTime) {
          params.date = selectedDate
          params.time = selectedTime
        }
        if (selectedDepartment) {
          params.departmentId = selectedDepartment
        }

        const res = await api.get('/doctor-schedules/public/available-doctors', { params })
        const list = Array.isArray(res.data) ? res.data : []
        
        // Map dữ liệu bác sĩ
        const mapped = list.map((d) => {
          return {
            id: d.id,
            name: d.Profile?.full_name || 'Bác sĩ',
            specialty: d.Specialty?.name || 'Chuyên khoa',
            department: d.Department?.name || 'Khoa',
            departmentId: d.Department?.id || null,
            gender: d.Profile?.gender === 'MALE' ? 'Nam' : (d.Profile?.gender === 'FEMALE' ? 'Nữ' : ''),
            bio: d.bio || '',
            licenseNo: d.license_no || '',
            avatarUrl: d.Profile?.avatar_url || null,
          }
        })
        
        setDoctors(mapped)
      } catch (e) {
        console.error('Error loading doctors:', e.message)
        setDoctors([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [selectedDate, selectedTime, selectedDepartment])

  // Filter doctors based on search term
  const filteredDoctors = useMemo(() => {
    let filtered = [...doctors]

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim()
      filtered = filtered.filter((doctor) => {
        const name = doctor.name?.toLowerCase() || ''
        const specialty = doctor.specialty?.toLowerCase() || ''
        const department = doctor.department?.toLowerCase() || ''
        const bio = doctor.bio?.toLowerCase() || ''
        return (
          name.includes(query) ||
          specialty.includes(query) ||
          department.includes(query) ||
          bio.includes(query)
        )
      })
    }

    return filtered
  }, [doctors, searchQuery])

  const getAvatarUrl = (doctor) => {
    if (doctor.avatarUrl) {
      // Use getImageUrl helper from api.js to handle URL conversion
      const imageUrl = getImageUrl(doctor.avatarUrl)
      if (imageUrl) {
        return imageUrl
      }
    }
    // Fallback to generated avatar
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name || 'Doctor')}&background=0ea5e9&color=fff&size=200&bold=true`
  }

  const clearFilters = () => {
    setSearchQuery('')
    setSelectedDepartment('')
    setSelectedDate('')
    setSelectedTime('')
  }

  const hasActiveFilters = searchQuery.trim() || selectedDepartment || selectedDate || selectedTime

  const getDepartmentName = (id) => {
    if (!id) return 'Tất cả'
    const dept = departments.find(d => d.id.toString() === id.toString())
    return dept?.name || 'Tất cả'
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Chọn ngày'
    const date = new Date(dateString)
    return date.toLocaleDateString('vi-VN', { 
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  const formatTime = (timeString) => {
    if (!timeString) return 'Chọn giờ'
    const [hours, minutes] = timeString.split(':')
    return `${hours}:${minutes}`
  }

  // Generate time options (8:00 - 17:00, every 30 minutes)
  const timeOptions = []
  for (let hour = 8; hour <= 17; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`
      timeOptions.push(timeStr)
    }
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#0EA5E9', '#0284C7']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation?.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Danh Sách Bác Sĩ</Text>
            <Text style={styles.headerSubtitle}>Chọn bác sĩ phù hợp</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#64748B" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm theo tên, chuyên khoa, khoa..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#94A3B8"
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color="#94A3B8" />
            </TouchableOpacity>
          ) : null}
        </View>
      </LinearGradient>

      {/* Filters Section */}
      <View style={styles.filtersSection}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersScroll}
        >
          {/* Department Filter */}
          <TouchableOpacity 
            style={[styles.filterChip, selectedDepartment && styles.filterChipActive]}
            onPress={() => setShowDepartmentModal(true)}
            disabled={departmentsLoading}
          >
            <Ionicons 
              name="business" 
              size={16} 
              color={selectedDepartment ? '#0EA5E9' : '#64748B'} 
              style={styles.filterIcon}
            />
            <Text style={[styles.filterChipText, selectedDepartment && styles.filterChipTextActive]}>
              {getDepartmentName(selectedDepartment)}
            </Text>
            <Ionicons 
              name="chevron-down" 
              size={14} 
              color={selectedDepartment ? '#0EA5E9' : '#64748B'} 
            />
          </TouchableOpacity>

          {/* Date Filter */}
          <TouchableOpacity 
            style={[styles.filterChip, selectedDate && styles.filterChipActive]}
            onPress={() => setShowDateModal(true)}
          >
            <Ionicons 
              name="calendar" 
              size={16} 
              color={selectedDate ? '#10B981' : '#64748B'} 
              style={styles.filterIcon}
            />
            <Text style={[styles.filterChipText, selectedDate && styles.filterChipTextActive]}>
              {formatDate(selectedDate)}
            </Text>
            {selectedDate && (
              <TouchableOpacity 
                onPress={(e) => {
                  e.stopPropagation()
                  setSelectedDate('')
                  setSelectedTime('')
                }}
                style={styles.filterRemove}
              >
                <Ionicons name="close-circle" size={16} color="#10B981" />
              </TouchableOpacity>
            )}
          </TouchableOpacity>

          {/* Time Filter */}
          <TouchableOpacity 
            style={[
              styles.filterChip, 
              selectedTime && styles.filterChipActive,
              !selectedDate && styles.filterChipDisabled
            ]}
            onPress={() => selectedDate && setShowTimeModal(true)}
            disabled={!selectedDate}
          >
            <Ionicons 
              name="time" 
              size={16} 
              color={selectedTime ? '#F59E0B' : '#64748B'} 
              style={styles.filterIcon}
            />
            <Text style={[
              styles.filterChipText, 
              selectedTime && styles.filterChipTextActive,
              !selectedDate && styles.filterChipTextDisabled
            ]}>
              {formatTime(selectedTime)}
            </Text>
            {selectedTime && (
        <TouchableOpacity 
                onPress={(e) => {
                  e.stopPropagation()
                  setSelectedTime('')
                }}
                style={styles.filterRemove}
              >
                <Ionicons name="close-circle" size={16} color="#F59E0B" />
              </TouchableOpacity>
            )}
        </TouchableOpacity>

          {/* Clear Filters */}
          {hasActiveFilters && (
        <TouchableOpacity 
              style={styles.clearFiltersBtn}
              onPress={clearFilters}
        >
              <Ionicons name="close-circle" size={16} color="#EF4444" />
              <Text style={styles.clearFiltersText}>Xóa bộ lọc</Text>
        </TouchableOpacity>
          )}
        </ScrollView>

        {/* Results Count */}
        <View style={styles.resultsCount}>
          <Text style={styles.resultsCountText}>
            Hiển thị <Text style={styles.resultsCountBold}>{filteredDoctors.length}</Text> trong tổng số{' '}
            <Text style={styles.resultsCountBold}>{doctors.length}</Text> bác sĩ
          </Text>
        </View>
      </View>

      {/* Department Modal */}
      <Modal
        visible={showDepartmentModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowDepartmentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn khoa</Text>
              <TouchableOpacity onPress={() => setShowDepartmentModal(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={[{ id: '', name: 'Tất cả' }, ...departments]}
              keyExtractor={(item) => item.id?.toString() || 'all'}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    selectedDepartment === item.id?.toString() && styles.modalItemSelected
                  ]}
                  onPress={() => {
                    setSelectedDepartment(item.id?.toString() || '')
                    setShowDepartmentModal(false)
                  }}
                >
                  <Text style={[
                    styles.modalItemText,
                    selectedDepartment === item.id?.toString() && styles.modalItemTextSelected
                  ]}>
                    {item.name}
                  </Text>
                  {selectedDepartment === item.id?.toString() && (
                    <Ionicons name="checkmark" size={20} color="#0EA5E9" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Date Modal */}
      <Modal
        visible={showDateModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowDateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn ngày khám</Text>
              <TouchableOpacity onPress={() => setShowDateModal(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>
            <View style={styles.datePickerContainer}>
              <Text style={styles.dateLabel}>Nhập ngày (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.dateInput}
                value={selectedDate}
                onChangeText={(text) => {
                  // Validate format YYYY-MM-DD
                  const dateRegex = /^\d{4}-\d{2}-\d{2}$/
                  if (text === '' || dateRegex.test(text)) {
                    setSelectedDate(text)
                  }
                }}
                placeholder="2024-12-25"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                maxLength={10}
              />
              <Text style={styles.dateHint}>
                Ví dụ: 2024-12-25 (Năm-Tháng-Ngày)
              </Text>
              {/* Quick date options */}
              <View style={styles.quickDateContainer}>
                <Text style={styles.quickDateLabel}>Hoặc chọn nhanh:</Text>
                <View style={styles.quickDateButtons}>
                  <TouchableOpacity
                    style={styles.quickDateBtn}
                    onPress={() => {
                      const today = new Date()
                      setSelectedDate(today.toISOString().split('T')[0])
                    }}
                  >
                    <Text style={styles.quickDateBtnText}>Hôm nay</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.quickDateBtn}
                    onPress={() => {
                      const tomorrow = new Date()
                      tomorrow.setDate(tomorrow.getDate() + 1)
                      setSelectedDate(tomorrow.toISOString().split('T')[0])
                    }}
                  >
                    <Text style={styles.quickDateBtnText}>Ngày mai</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.quickDateBtn}
                    onPress={() => {
                      const nextWeek = new Date()
                      nextWeek.setDate(nextWeek.getDate() + 7)
                      setSelectedDate(nextWeek.toISOString().split('T')[0])
                    }}
                  >
                    <Text style={styles.quickDateBtnText}>Tuần sau</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            <TouchableOpacity
              style={styles.modalConfirmBtn}
              onPress={() => setShowDateModal(false)}
            >
              <Text style={styles.modalConfirmText}>Xác nhận</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Time Modal */}
      <Modal
        visible={showTimeModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowTimeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn giờ khám</Text>
              <TouchableOpacity onPress={() => setShowTimeModal(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={timeOptions}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    selectedTime === item && styles.modalItemSelected
                  ]}
                  onPress={() => {
                    setSelectedTime(item)
                    setShowTimeModal(false)
                  }}
                >
                  <Text style={[
                    styles.modalItemText,
                    selectedTime === item && styles.modalItemTextSelected
                  ]}>
                    {item}
                  </Text>
                  {selectedTime === item && (
                    <Ionicons name="checkmark" size={20} color="#F59E0B" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Doctors List */}
      <ScrollView 
        style={styles.doctorsList}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.doctorsListContent}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#0EA5E9" />
            <Text style={styles.loadingText}>Đang tải danh sách bác sĩ...</Text>
          </View>
        ) : filteredDoctors.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="medical-outline" size={64} color="#CBD5E1" />
          </View>
            <Text style={styles.emptyTitle}>
              {hasActiveFilters ? 'Không tìm thấy bác sĩ' : 'Chưa có bác sĩ'}
            </Text>
            <Text style={styles.emptyText}>
              {hasActiveFilters 
                ? 'Không có bác sĩ nào phù hợp với tiêu chí tìm kiếm'
                : 'Hiện chưa có bác sĩ nào trong hệ thống'}
            </Text>
            {hasActiveFilters && (
              <View style={styles.emptyButtonContainer}>
                <TouchableOpacity style={styles.emptyButton} onPress={clearFilters}>
                  <Text style={styles.emptyButtonText}>Xóa bộ lọc</Text>
                </TouchableOpacity>
          </View>
        )}
              </View>
        ) : (
          filteredDoctors.map((doctor) => (
              <TouchableOpacity
              key={doctor.id}
              style={styles.doctorCard}
              onPress={() => navigation.navigate('DoctorSchedule', { 
                doctorId: doctor.id, 
                doctorName: doctor.name 
              })}
              activeOpacity={0.7}
            >
              {/* Avatar */}
              <View style={styles.avatarContainer}>
                <Image
                  source={{ uri: getAvatarUrl(doctor) }}
                  style={styles.avatar}
                  onError={(error) => {
                    console.log('Error loading avatar for doctor:', doctor.name, error.nativeEvent?.error)
                  }}
                  resizeMode="cover"
                />
                <View style={styles.availableBadge}>
                  <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                </View>
            </View>

              {/* Info */}
              <View style={styles.doctorInfo}>
                <Text style={styles.doctorName}>{doctor.name}</Text>
                
                {doctor.specialty && (
                  <View style={styles.infoRow}>
                    <Ionicons name="medical" size={14} color="#0EA5E9" />
                    <Text style={styles.infoText}>{doctor.specialty}</Text>
            </View>
                )}

                {doctor.department && (
                  <View style={styles.infoRow}>
                    <Ionicons name="business" size={14} color="#64748B" />
                    <Text style={styles.infoText}>{doctor.department}</Text>
            </View>
                )}

                {doctor.bio && (
                  <Text style={styles.bioText} numberOfLines={2}>
                    {doctor.bio}
                  </Text>
                )}
            </View>

              {/* Action Button */}
              <View style={styles.actionContainer}>
                <TouchableOpacity
                  style={styles.bookButton}
                  onPress={() => navigation.navigate('DoctorSchedule', { 
                    doctorId: doctor.id, 
                    doctorName: doctor.name 
                  })}
                >
                  <Ionicons name="calendar" size={16} color="white" />
                  <Text style={styles.bookButtonText}>Đặt lịch</Text>
                </TouchableOpacity>
            </View>
            </TouchableOpacity>
          ))
        )}
        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: 'white',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 48,
  },
  searchIcon: { 
    marginRight: 8 
  },
  searchInput: { 
    flex: 1, 
    fontSize: 16, 
    color: '#1E293B' 
  },

  filtersSection: {
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 12,
  },
  filtersScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  filterChipActive: {
    borderColor: '#0EA5E9',
    backgroundColor: '#F0F9FF',
  },
  filterChipDisabled: {
    opacity: 0.5,
  },
  filterIcon: {
    marginRight: 6,
  },
  filterChipText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 14,
    marginRight: 6,
  },
  filterChipTextActive: {
    color: '#0EA5E9',
  },
  filterChipTextDisabled: {
    color: '#94A3B8',
  },
  filterRemove: {
    marginLeft: 4,
  },
  clearFiltersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#FEE2E2',
  },
  clearFiltersText: {
    color: '#EF4444',
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 4,
  },
  resultsCount: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  resultsCountText: {
    fontSize: 13,
    color: '#64748B',
  },
  resultsCountBold: {
    fontWeight: '700',
    color: '#1E293B',
  },

  doctorsList: {
    flex: 1,
  },
  doctorsListContent: {
    padding: 16,
    flexGrow: 1,
  },
  loadingContainer: {
    padding: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
  },
  emptyContainer: {
    padding: 40,
  },
  emptyIconContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyButtonContainer: {
    alignItems: 'center',
  },
  emptyButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: '#0EA5E9',
  },
  emptyButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },

  doctorCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E2E8F0',
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  availableBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 2,
  },
  doctorInfo: {
    flex: 1,
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  infoText: {
    fontSize: 14,
    color: '#64748B',
    marginLeft: 6,
  },
  bioText: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 8,
    lineHeight: 18,
  },
  actionContainer: {
    justifyContent: 'center',
    marginLeft: 8,
  },
  bookButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#0EA5E9',
    gap: 6,
  },
  bookButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
  
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E293B',
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalItemSelected: {
    backgroundColor: '#F0F9FF',
  },
  modalItemText: {
    fontSize: 16,
    color: '#1E293B',
  },
  modalItemTextSelected: {
    color: '#0EA5E9',
    fontWeight: '600',
  },
  datePickerContainer: {
    padding: 20,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 8,
  },
  dateInput: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1E293B',
    backgroundColor: '#F8FAFC',
    marginBottom: 12,
  },
  dateHint: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 16,
  },
  quickDateContainer: {
    marginTop: 8,
  },
  quickDateLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 12,
  },
  quickDateButtons: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  quickDateBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#F0F9FF',
    borderWidth: 1.5,
    borderColor: '#0EA5E9',
  },
  quickDateBtnText: {
    color: '#0EA5E9',
    fontWeight: '600',
    fontSize: 14,
  },
  modalConfirmBtn: {
    marginHorizontal: 20,
    marginTop: 12,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#0EA5E9',
    alignItems: 'center',
  },
  modalConfirmText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
})

export default DoctorsListScreen
