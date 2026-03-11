// Màn hình Home - Bệnh viện Style
import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import api, { labPackageService, healthPackageService, doctorService, getImageUrl, notificationService } from '../services/api'

const { width } = Dimensions.get('window')

const HomeScreen = ({ navigation }) => {
  const [unreadCount, setUnreadCount] = useState(0)

  // Load unread notifications count
  useEffect(() => {
    loadUnreadCount()
    // Polling mỗi 30 giây
    const interval = setInterval(loadUnreadCount, 30000)
    return () => clearInterval(interval)
  }, [])

  const loadUnreadCount = async () => {
    try {
      const data = await notificationService.getAll({ unread_only: true, limit: 1 })
      setUnreadCount(data.unread_count || 0)
    } catch (e) {
      console.error('Error loading unread count:', e)
    }
  }

  // Các dịch vụ chính
  const services = [
    {
      id: 1,
      icon: 'calendar-outline',
      title: 'Đặt Lịch Khám',
      color: '#0EA5E9',
      screen: 'Appointments'
    },
    {
      id: 2,
      icon: 'people-outline',
      title: 'Bác Sĩ',
      color: '#10B981',
      screen: 'Doctors'
    },
    {
      id: 3,
      icon: 'medical-outline',
      title: 'Dịch Vụ Y Tế',
      color: '#F59E0B',
      screen: 'LabPackages' // navigate to all packages (lab + health)
    },
    {
      id: 4,
      icon: 'document-text-outline',
      title: 'Hồ Sơ Bệnh Án',
      color: '#8B5CF6',
      screen: 'MedicalRecords'
    },
  ]

  const [labPackages, setLabPackages] = useState([])
  const [healthPackages, setHealthPackages] = useState([])
  const [doctors, setDoctors] = useState([])

  useEffect(() => {
    const loadPackages = async () => {
      try {
        const data = await labPackageService.getAll()
        const featured = Array.isArray(data) ? data.filter(p => (p.show_on_home !== false)) : []
        setLabPackages(featured.slice(0, 5)) // show top 5 on home
      } catch (e) {
        setLabPackages([])
      }
    }
    const loadHealthPackages = async () => {
      try {
        const data = await healthPackageService.getAll()
        const featured = Array.isArray(data) ? data.filter(p => (p.is_active !== false && p.show_on_home !== false)) : []
        setHealthPackages(featured.slice(0, 5)) // show top 5 on home
      } catch (e) {
        setHealthPackages([])
      }
    }
    const loadDoctors = async () => {
      try {
        // Chỉ lấy các bác sĩ có lịch làm việc HÔM NAY
        const today = new Date().toISOString().split('T')[0] // Format: YYYY-MM-DD
        const res = await api.get('/doctor-schedules/public/available-doctors', {
          params: { date: today }
        })
        const items = Array.isArray(res.data) ? res.data.slice(0, 5) : []
        setDoctors(items)
      } catch (e) {
        console.error('Error loading featured doctors:', e.message)
        setDoctors([])
      }
    }
    loadPackages()
    loadHealthPackages()
    loadDoctors()
  }, [])

  // Bác sĩ nổi bật
  const featuredDoctors = [
    {
      id: 1,
      name: 'BS. Nguyễn Văn A',
      specialty: 'Tim Mạch',
      image: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAiIGhlaWdodD0iODAiIHZpZXdCb3g9IjAgMCA4MCA4MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iNDAiIGN5PSI0MCIgcj0iNDAiIGZpbGw9IiNFNUU3RUIiLz4KPHN2ZyB4PSIyMCIgeT0iMjAiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPgo8cGF0aCBkPSJNMTIgMTJDMTQuMjA5MSAxMiAxNiAxMC4yMDkxIDE2IDhDMTYgNS43OTA5IDE0LjIwOTEgNCAxMiA0QzkuNzkwODYgNCA4IDUuNzkwOSA4IDhDOCAxMC4yMDkxIDkuNzkwODYgMTIgMTJaIiBmaWxsPSIjNkI3MjgwIi8+CjxwYXRoIGQ9Ik0xMiAxNEM5LjIzOTE0IDE0IDcgMTYuMjM5MSA3IDE5SDlDMTEgMTkgMTEgMTcgMTIgMTdDMTMgMTcgMTMgMTkgMTUgMTlIMTdDMTcgMTYuMjM5MSAxNC43NjA5IDE0IDEyIDE0WiIgZmlsbD0iIzZCNzI4MCIvPgo8L3N2Zz4KPC9zdmc+',
      rating: 4.8,
    },
    {
      id: 2,
      name: 'BS. Trần Thị B',
      specialty: 'Nội Tổng Quát',
      image: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAiIGhlaWdodD0iODAiIHZpZXdCb3g9IjAgMCA4MCA4MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iNDAiIGN5PSI0MCIgcj0iNDAiIGZpbGw9IiNFNUU3RUIiLz4KPHN2ZyB4PSIyMCIgeT0iMjAiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPgo8cGF0aCBkPSJNMTIgMTJDMTQuMjA5MSAxMiAxNiAxMC4yMDkxIDE2IDhDMTYgNS43OTA5IDE0LjIwOTEgNCAxMiA0QzkuNzkwODYgNCA4IDUuNzkwOSA4IDhDOCAxMC4yMDkxIDkuNzkwODYgMTIgMTJaIiBmaWxsPSIjNkI3MjgwIi8+CjxwYXRoIGQ9Ik0xMiAxNEM5LjIzOTE0IDE0IDcgMTYuMjM5MSA3IDE5SDlDMTEgMTkgMTEgMTcgMTIgMTdDMTMgMTcgMTMgMTkgMTUgMTlIMTdDMTcgMTYuMjM5MSAxNC43NjA5IDE0IDEyIDE0WiIgZmlsbD0iIzZCNzI4MCIvPgo8L3N2Zz4KPC9zdmc+',
      rating: 4.9,
    },
  ]

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header với Gradient */}
      <LinearGradient
        colors={['#0EA5E9', '#0284C7', '#0369A1']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <View style={styles.logoContainer}>
              <Text style={styles.logoText}>M+</Text>
            </View>
            <View style={styles.headerTextContainer}>
              <Text style={styles.greeting}>Xin chào! 👋</Text>
              <Text style={styles.headerTitle}>Medbooking</Text>
              <Text style={styles.headerSubtitle}>Hệ thống đặt khám trực tuyến</Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.notificationButton}
            onPress={() => navigation.navigate('Notifications')}
            activeOpacity={0.7}
          >
            <Ionicons name="notifications-outline" size={24} color="white" />
            {unreadCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
        
        {/* Decorative circles */}
        <View style={styles.headerDecoration}>
          <View style={[styles.decorativeCircle, styles.circle1]} />
          <View style={[styles.decorativeCircle, styles.circle2]} />
        </View>
      </LinearGradient>

      {/* Dịch Vụ Nhanh */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Dịch Vụ Nhanh</Text>
          <Ionicons name="flash" size={20} color="#F59E0B" />
        </View>
        <View style={styles.servicesGrid}>
          {services.map((service) => (
            <TouchableOpacity
              key={service.id}
              style={styles.serviceCard}
              onPress={() => navigation?.navigate(service.screen)}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={[service.color + '20', service.color + '10']}
                style={styles.serviceIconGradient}
              >
                <View style={[styles.serviceIcon, { backgroundColor: service.color + '15' }]}>
                  <Ionicons name={service.icon} size={32} color={service.color} />
                </View>
              </LinearGradient>
              <Text style={styles.serviceTitle}>{service.title}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Gói xét nghiệm nổi bật */}
      {labPackages.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="flask" size={22} color="#10B981" style={styles.sectionIcon} />
              <Text style={styles.sectionTitle}>Gói xét nghiệm</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('LabPackages', { activeTab: 'lab' })}>
              <Text style={styles.seeAllText}>Xem tất cả</Text>
            </TouchableOpacity>
          </View>
          {labPackages.map((pkg) => {
            const priceNum = Number(pkg.price_vnd ?? pkg.price ?? pkg.priceVND ?? 0)
            const priceText = isNaN(priceNum) ? '—' : priceNum.toLocaleString('vi-VN') + ' đ'
            return (
              <TouchableOpacity 
                key={pkg.id} 
                style={styles.labCardFull}
                onPress={() => navigation.navigate('LabPackages', { activeTab: 'lab' })}
                activeOpacity={0.8}
              > 
                <View style={styles.labCardHeader}>
                  <View style={styles.labHeader}>
                    <View style={styles.labCodeBadge}>
                      <Ionicons name="flask-outline" size={14} color="#10B981" />
                      <Text style={styles.labCode}>{pkg.code || 'Gói'}</Text>
                    </View>
                    {pkg.is_active === false ? (
                      <View style={styles.inactiveBadge}>
                        <Text style={styles.labInactive}>Ngừng</Text>
                      </View>
                    ) : (
                      <View style={styles.activeBadge}>
                        <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                        <Text style={styles.activeText}>Hoạt động</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.labName}>{pkg.name}</Text>
                  <Text style={styles.labDesc} numberOfLines={2}>{pkg.description || ' '}</Text>
                </View>
                <View style={styles.labFooter}>
                  <View>
                    <Text style={styles.labPriceLabel}>Giá</Text>
                    <Text style={styles.labPrice}>{priceText}</Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.labBtn}
                    onPress={() => navigation.navigate('LabPackages', { activeTab: 'lab' })}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="calendar-outline" size={16} color="white" />
                    <Text style={styles.labBtnText}>Đặt ngay</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            )
          })}
        </View>
      )}

      {/* Gói khám sức khỏe nổi bật */}
      {healthPackages.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="heart" size={22} color="#EF4444" style={styles.sectionIcon} />
              <Text style={styles.sectionTitle}>Gói khám sức khỏe</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('LabPackages', { activeTab: 'health' })}>
              <Text style={styles.seeAllText}>Xem tất cả</Text>
            </TouchableOpacity>
          </View>
          {healthPackages.map((pkg) => {
            const priceNum = Number(pkg.price_vnd ?? pkg.price ?? pkg.priceVND ?? 0)
            const priceText = isNaN(priceNum) ? '—' : priceNum.toLocaleString('vi-VN') + ' đ'
            return (
              <TouchableOpacity 
                key={pkg.id} 
                style={styles.healthCardFull}
                onPress={() => navigation.navigate('LabPackages', { activeTab: 'health' })}
                activeOpacity={0.8}
              > 
                <View style={styles.labCardHeader}>
                  <View style={styles.labHeader}>
                    <View style={styles.healthCodeBadge}>
                      <Ionicons name="heart-outline" size={14} color="#EF4444" />
                      <Text style={styles.healthCode}>{pkg.code || 'Gói'}</Text>
                    </View>
                    {pkg.is_active === false ? (
                      <View style={styles.inactiveBadge}>
                        <Text style={styles.labInactive}>Ngừng</Text>
                      </View>
                    ) : (
                      <View style={styles.activeBadge}>
                        <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                        <Text style={styles.activeText}>Hoạt động</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.labName}>{pkg.name}</Text>
                  <Text style={styles.labDesc} numberOfLines={2}>{pkg.description || ' '}</Text>
                </View>
                <View style={styles.labFooter}>
                  <View>
                    <Text style={styles.labPriceLabel}>Giá</Text>
                    <Text style={styles.healthPrice}>{priceText}</Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.healthBtn}
                    onPress={() => navigation.navigate('LabPackages', { activeTab: 'health' })}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="calendar-outline" size={16} color="white" />
                    <Text style={styles.labBtnText}>Đặt ngay</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            )
          })}
        </View>
      )}

      {/* Bác Sĩ Nổi Bật */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="medical" size={22} color="#0EA5E9" style={styles.sectionIcon} />
            <Text style={styles.sectionTitle}>Bác Sĩ Nổi Bật</Text>
          </View>
          <TouchableOpacity onPress={() => navigation?.navigate('Doctors')} activeOpacity={0.7}>
            <Text style={styles.seeAllText}>Xem tất cả →</Text>
          </TouchableOpacity>
        </View>
        
        {doctors.length === 0 ? (
          <View style={styles.emptyDoctorsContainer}>
            <Ionicons name="people-outline" size={48} color="#CBD5E1" />
            <Text style={styles.emptyDoctorsText}>Chưa có bác sĩ nào hôm nay</Text>
          </View>
        ) : (
          doctors.map((doctor) => {
            const avatarUrl = getImageUrl(doctor.Profile?.avatar_url)
            const hasAvatar = !!avatarUrl
            return (
              <TouchableOpacity 
                key={doctor.id} 
                style={styles.doctorCard} 
                onPress={() => navigation?.navigate('DoctorSchedule', { doctorId: doctor.id })}
                activeOpacity={0.8}
              >
                <View style={styles.doctorImageContainer}>
                  {hasAvatar ? (
                    <Image
                      source={{ uri: avatarUrl }}
                      style={styles.doctorImage}
                      onError={(e) => {
                        console.log('Failed to load image:', avatarUrl, e.nativeEvent.error)
                      }}
                      resizeMode="cover"
                    />
                  ) : (
                    <LinearGradient
                      colors={['#0EA5E9', '#0284C7']}
                      style={[styles.doctorImage, styles.doctorImagePlaceholder]}
                    >
                      <Ionicons name="person" size={32} color="white" />
                    </LinearGradient>
                  )}
                  <View style={styles.availableBadge}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                  </View>
                </View>
                <View style={styles.doctorInfo}>
                  <Text style={styles.doctorName}>{doctor.Profile?.full_name || 'Bác sĩ'}</Text>
                  <View style={styles.doctorSpecialtyRow}>
                    <Ionicons name="medical-outline" size={14} color="#64748B" />
                    <Text style={styles.doctorSpecialty}>
                      {doctor.Specialty?.name || doctor.Department?.name || 'Chuyên khoa'}
                    </Text>
                  </View>
                  {doctor.Department?.name && doctor.Specialty?.name && (
                    <View style={styles.doctorDepartmentRow}>
                      <Ionicons name="business-outline" size={12} color="#94A3B8" />
                      <Text style={styles.doctorDepartment}>{doctor.Department.name}</Text>
                    </View>
                  )}
                  <View style={styles.ratingContainer}>
                    <Ionicons name="star" size={14} color="#F59E0B" />
                    <Text style={styles.ratingText}>4.8</Text>
                    <Text style={styles.reviewsText}>(120+ đánh giá)</Text>
                  </View>
                </View>
                <TouchableOpacity 
                  style={styles.bookButton} 
                  onPress={() => navigation?.navigate('DoctorSchedule', { doctorId: doctor.id })}
                  activeOpacity={0.8}
                >
                  <Ionicons name="calendar-outline" size={16} color="white" />
                  <Text style={styles.bookButtonText}>Đặt Lịch</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            )
          })
        )}
      </View>

      {/* Thông Tin Y Tế */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="newspaper" size={22} color="#8B5CF6" style={styles.sectionIcon} />
            <Text style={styles.sectionTitle}>Tin Tức Sức Khỏe</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.newsCard} activeOpacity={0.8}>
          <LinearGradient
            colors={['#0EA5E9', '#0284C7']}
            style={styles.newsImagePlaceholder}
          >
            <Ionicons name="heart" size={32} color="white" />
          </LinearGradient>
          <View style={styles.newsContent}>
            <Text style={styles.newsTitle}>
              7 cách phòng ngừa bệnh tim mạch hiệu quả
            </Text>
            <View style={styles.newsMeta}>
              <Ionicons name="time-outline" size={12} color="#94A3B8" />
              <Text style={styles.newsDate}>2 ngày trước</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.newsCard} activeOpacity={0.8}>
          <LinearGradient
            colors={['#10B981', '#059669']}
            style={styles.newsImagePlaceholder}
          >
            <Ionicons name="restaurant" size={32} color="white" />
          </LinearGradient>
          <View style={styles.newsContent}>
            <Text style={styles.newsTitle}>
              Chế độ ăn uống cho người tiểu đường
            </Text>
            <View style={styles.newsMeta}>
              <Ionicons name="time-outline" size={12} color="#94A3B8" />
              <Text style={styles.newsDate}>5 ngày trước</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#CBD5E1" />
        </TouchableOpacity>
      </View>

      <View style={{ height: 20 }} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    position: 'relative',
    overflow: 'hidden',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    zIndex: 2,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logoContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  headerTextContainer: {
    flex: 1,
  },
  greeting: {
    fontSize: 14,
    color: '#E0F2FE',
    marginBottom: 4,
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#E0F2FE',
    fontWeight: '400',
  },
  headerDecoration: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  decorativeCircle: {
    position: 'absolute',
    borderRadius: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  circle1: {
    width: 120,
    height: 120,
    top: -40,
    right: -40,
  },
  circle2: {
    width: 80,
    height: 80,
    bottom: -20,
    left: -20,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#EF4444',
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionIcon: {
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 0,
  },
  seeAllText: {
    fontSize: 14,
    color: '#0EA5E9',
    fontWeight: '600',
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  serviceCard: {
    width: '48%',
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  serviceIconGradient: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  serviceIcon: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  serviceTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
    textAlign: 'center',
  },
  doctorCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  doctorImageContainer: {
    position: 'relative',
    marginRight: 12,
  },
  doctorImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#E2E8F0',
    borderWidth: 3,
    borderColor: '#F0F9FF',
  },
  doctorImagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  availableBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 2,
    borderWidth: 2,
    borderColor: '#F0F9FF',
  },
  doctorInfo: {
    flex: 1,
    marginLeft: 12,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 4,
  },
  doctorSpecialtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  doctorSpecialty: {
    fontSize: 14,
    color: '#64748B',
    marginLeft: 4,
    fontWeight: '500',
  },
  doctorDepartmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  doctorDepartment: {
    fontSize: 12,
    color: '#94A3B8',
    marginLeft: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  emptyDoctorsContainer: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: 'white',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderStyle: 'dashed',
  },
  emptyDoctorsText: {
    marginTop: 16,
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
    marginLeft: 4,
  },
  reviewsText: {
    fontSize: 12,
    color: '#64748B',
    marginLeft: 4,
  },
  bookButton: {
    backgroundColor: '#0EA5E9',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#0EA5E9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  bookButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  newsCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    alignItems: 'center',
  },
  newsImagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  newsContent: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  newsTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 8,
    lineHeight: 20,
  },
  newsMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  newsDate: {
    fontSize: 12,
    color: '#94A3B8',
  },
  labCard: {
    width: 260,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB'
  },
  labCardFull: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 18,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  healthCardFull: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 18,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
  },
  labCardHeader: {
    marginBottom: 12,
  },
  labHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    marginBottom: 8,
  },
  labCodeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  healthCodeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  labCode: { 
    color: '#10B981', 
    fontWeight: '700',
    fontSize: 12,
  },
  healthCode: { 
    color: '#EF4444', 
    fontWeight: '700',
    fontSize: 12,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  activeText: {
    color: '#10B981',
    fontSize: 11,
    fontWeight: '600',
  },
  inactiveBadge: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  labInactive: { 
    color: '#EF4444', 
    fontSize: 11,
    fontWeight: '600',
  },
  labName: { 
    fontSize: 17, 
    fontWeight: '700', 
    color: '#0F172A', 
    marginTop: 4,
    marginBottom: 6,
  },
  labDesc: { 
    color: '#64748B', 
    fontSize: 13, 
    marginTop: 4,
    lineHeight: 18,
  },
  labFooter: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-end', 
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  labPriceLabel: {
    fontSize: 11,
    color: '#94A3B8',
    marginBottom: 2,
  },
  labPrice: { 
    color: '#10B981', 
    fontWeight: '700',
    fontSize: 18,
  },
  healthPrice: { 
    color: '#EF4444', 
    fontWeight: '700',
    fontSize: 18,
  },
  labBtn: { 
    backgroundColor: '#10B981', 
    paddingVertical: 10, 
    paddingHorizontal: 16, 
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  healthBtn: { 
    backgroundColor: '#EF4444', 
    paddingVertical: 10, 
    paddingHorizontal: 16, 
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  labBtnText: { 
    color: 'white', 
    fontWeight: '700',
    fontSize: 14,
  },
})

export default HomeScreen
