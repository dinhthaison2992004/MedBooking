// Màn hình danh sách gói xét nghiệm và khám sức khỏe - Logic giống web
import React, { useEffect, useState, useMemo } from 'react'
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Modal,
  Alert,
  Image,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { labPackageService, healthPackageService } from '../services/api'
import api from '../services/api'

const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

const generateNextWeekDates = () => {
  const today = new Date()
  const dayOfWeek = today.getDay()
  const daysUntilMonday = dayOfWeek === 0 ? 1 : (8 - dayOfWeek) % 7 || 7
  const nextMonday = new Date(today)
  nextMonday.setDate(today.getDate() + daysUntilMonday)
  nextMonday.setHours(0, 0, 0, 0)

  const dates = []
  for (let i = 0; i < 7; i++) {
    const date = new Date(nextMonday)
    date.setDate(nextMonday.getDate() + i)
    dates.push({
      iso: date.toISOString().split('T')[0],
      dayName: dayNames[date.getDay()],
      dayNumber: date.getDate(),
      label: `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`
    })
  }
  return dates
}

const generateTimeSlots = () => {
  const slots = []
  for (let hour = 8; hour < 17; hour++) {
    const start = `${pad(hour)}:00`
    const end = `${pad(hour + 1)}:00`
    slots.push({
      value: start,
      label: `${start} - ${end}`
    })
  }
  return slots
}

const LabPackagesScreen = ({ navigation, route }) => {
  const activeTabFromRoute = route?.params?.activeTab || 'all' // 'all', 'lab', or 'health'
  const [activeTab, setActiveTab] = useState(activeTabFromRoute)
  const [labPackages, setLabPackages] = useState([])
  const [healthPackages, setHealthPackages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [priceRange, setPriceRange] = useState('all')
  const [bookingPackage, setBookingPackage] = useState(null)
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [bookingLoading, setBookingLoading] = useState(false)
  const [availableDates, setAvailableDates] = useState([])
  const [availableTimes, setAvailableTimes] = useState([])
  const [packagePayment, setPackagePayment] = useState(null)
  const [checkingPayment, setCheckingPayment] = useState(false)
  const [paymentConfirmed, setPaymentConfirmed] = useState(false)

  useEffect(() => {
    setAvailableDates(generateNextWeekDates())
    setAvailableTimes(generateTimeSlots())
  }, [])

  useEffect(() => {
    const loadPackages = async () => {
      try {
        setLoading(true)
        setError('')
        
        // Load both types of packages
        const [labData, healthData] = await Promise.all([
          labPackageService.getActive().catch(() => []),
          healthPackageService.getActive().catch(() => [])
        ])
        
        setLabPackages(Array.isArray(labData) ? labData : [])
        setHealthPackages(Array.isArray(healthData) ? healthData : [])
      } catch (err) {
        setError(err.response?.data?.message || 'Không thể tải danh sách gói')
        setLabPackages([])
        setHealthPackages([])
      } finally {
        setLoading(false)
      }
    }
    
    loadPackages()
  }, [])

  // Update activeTab when route params change
  useEffect(() => {
    if (route?.params?.activeTab) {
      setActiveTab(route.params.activeTab)
    }
  }, [route?.params?.activeTab])

  // Combine packages based on active tab
  const packages = useMemo(() => {
    if (activeTab === 'lab') {
      return labPackages.map(pkg => ({ ...pkg, _packageType: 'lab' }))
    } else if (activeTab === 'health') {
      return healthPackages.map(pkg => ({ ...pkg, _packageType: 'health' }))
    } else {
      // 'all' - combine both
      return [
        ...labPackages.map(pkg => ({ ...pkg, _packageType: 'lab' })),
        ...healthPackages.map(pkg => ({ ...pkg, _packageType: 'health' }))
      ]
    }
  }, [activeTab, labPackages, healthPackages])

  // Filter packages
  const filteredPackages = useMemo(() => {
    let filtered = [...packages]

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim()
      filtered = filtered.filter((pkg) => {
        const name = pkg.name?.toLowerCase() || ''
        const description = pkg.description?.toLowerCase() || ''
        return name.includes(term) || description.includes(term)
      })
    }

    if (priceRange !== 'all') {
      filtered = filtered.filter((pkg) => {
        const price = pkg.price || 0
        switch (priceRange) {
          case 'under-500k':
            return price < 500000
          case '500k-1m':
            return price >= 500000 && price < 1000000
          case '1m-2m':
            return price >= 1000000 && price < 2000000
          case 'over-2m':
            return price >= 2000000
          default:
            return true
        }
      })
    }

    return filtered
  }, [packages, searchTerm, priceRange])

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price)
  }

  const handleBookPackage = (pkg) => {
    setBookingPackage(pkg)
    setShowBookingModal(true)
    const dates = generateNextWeekDates()
    setAvailableDates(dates)
    setSelectedDate(dates[0]?.iso || '')
    setSelectedTime('')
    setPackagePayment(null)
    setPaymentConfirmed(false)
    setCheckingPayment(false)
  }

  const handleConfirmBooking = async () => {
    if (!selectedDate || !selectedTime || !bookingPackage) {
      Alert.alert('Thông báo', 'Vui lòng chọn ngày và giờ thực hiện.')
      return
    }

    try {
      setBookingLoading(true)
      setPackagePayment(null)
      // Determine package type from the package object
      const packageTypeValue = bookingPackage._packageType || (healthPackages.find(p => p.id === bookingPackage.id) ? 'health' : 'lab')
      const bookingData = {
        package_type: packageTypeValue,
        package_id: bookingPackage.id,
        appointment_date: selectedDate,
        appointment_time: selectedTime,
        notes: `Đặt lịch ${packageTypeValue === 'lab' ? 'xét nghiệm' : 'khám sức khỏe'}: ${bookingPackage.name}`
      }

      const response = await api.post('/booking/package/sepay', bookingData)
      const booking = response.data?.booking
      const payment = response.data?.payment

      if (!booking?.id || !payment) {
        throw new Error('Không tạo được mã thanh toán')
      }

      setPackagePayment({
        bookingId: booking.id,
        qrCode: payment.qr_data_url || payment.qr_code,
        amount: payment.amount || response.data?.invoice?.total_amount,
        accountNumber: payment.account_number,
        accountName: payment.account_name,
        invoiceCode: response.data?.invoice?.code || payment.content
      })
      setPaymentConfirmed(false)
    } catch (err) {
      Alert.alert('Lỗi', err.response?.data?.message || 'Không thể đặt lịch. Vui lòng thử lại.')
    } finally {
      setBookingLoading(false)
    }
  }

  const checkPackagePayment = React.useCallback(async ({ silent = false, skipLoader = false } = {}) => {
    if (!packagePayment?.bookingId) return
    try {
      if (!skipLoader) setCheckingPayment(true)
      const res = await api.get(`/booking/package/booking/${packagePayment.bookingId}`)
      const status = res.data?.booking?.status
      if (status === 'confirmed') {
        setPaymentConfirmed(true)
        await AsyncStorage.setItem('lastPackageBooking', JSON.stringify({ bookingId: packagePayment.bookingId, method: 'SEPAY' }))
        navigation.navigate('Main', { 
          screen: 'Appointments', 
          params: { focusPackageBookingId: packagePayment.bookingId } 
        })
        setShowBookingModal(false)
        return
      }
      if (!silent) {
        Alert.alert('Thông báo', 'Thanh toán chưa được ghi nhận. Vui lòng đợi thêm ít phút.')
      }
    } catch (err) {
      if (!silent) {
        Alert.alert('Lỗi', err.response?.data?.message || err.message || 'Không kiểm tra được trạng thái thanh toán')
      }
    } finally {
      if (!skipLoader) setCheckingPayment(false)
    }
  }, [packagePayment, navigation])

  React.useEffect(() => {
    if (!packagePayment?.bookingId || paymentConfirmed) return
    const interval = setInterval(() => {
      checkPackagePayment({ silent: true, skipLoader: true })
    }, 5000)
    checkPackagePayment({ silent: true, skipLoader: true })
    return () => clearInterval(interval)
  }, [packagePayment?.bookingId, paymentConfirmed, checkPackagePayment])

  const clearFilters = () => {
    setSearchTerm('')
    setPriceRange('all')
  }

  const hasActiveFilters = searchTerm.trim() || priceRange !== 'all'

  const title = 'Dịch Vụ Y Tế'
  const description = 'Chọn gói dịch vụ phù hợp với nhu cầu của bạn'

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0EA5E9" />
        <Text style={styles.loadingText}>Đang tải...</Text>
        </View>
    )
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={64} color="#EF4444" />
        <Text style={styles.errorTitle}>Lỗi</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.errorButton} onPress={() => navigation.goBack()}>
          <Text style={styles.errorButtonText}>Quay lại</Text>
          </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#F59E0B', '#D97706']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <View style={styles.iconContainer}>
              <Ionicons name="medical-outline" size={28} color="white" />
            </View>
            <Text style={styles.headerTitle}>{title}</Text>
            <Text style={styles.headerSubtitle}>{description}</Text>
          </View>
          <View style={{ width: 24 }} />
        </View>
      </LinearGradient>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabScrollContent}
        >
          <TouchableOpacity
            style={[styles.tab, activeTab === 'all' && styles.tabActive]}
            onPress={() => setActiveTab('all')}
          >
            <Text style={[styles.tabText, activeTab === 'all' && styles.tabTextActive]}>
              Tất Cả
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'lab' && styles.tabActive]}
            onPress={() => setActiveTab('lab')}
          >
            <Ionicons 
              name="flask-outline" 
              size={18} 
              color={activeTab === 'lab' ? '#0EA5E9' : '#64748B'} 
              style={styles.tabIcon}
            />
            <Text style={[styles.tabText, activeTab === 'lab' && styles.tabTextActive]}>
              Xét Nghiệm
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'health' && styles.tabActive]}
            onPress={() => setActiveTab('health')}
          >
            <Ionicons 
              name="heart-outline" 
              size={18} 
              color={activeTab === 'health' ? '#10B981' : '#64748B'} 
              style={styles.tabIcon}
            />
            <Text style={[styles.tabText, activeTab === 'health' && styles.tabTextActive]}>
              Khám Sức Khỏe
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Search and Filter */}
      <View style={styles.filtersSection}>
        {/* Search */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#64748B" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm theo tên, mô tả..."
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholderTextColor="#94A3B8"
          />
          {searchTerm ? (
            <TouchableOpacity onPress={() => setSearchTerm('')}>
              <Ionicons name="close-circle" size={20} color="#94A3B8" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Price Filter */}
        <View style={styles.filterRow}>
          <Text style={styles.filterLabel}>Lọc theo giá:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.priceFilters}>
            {[
              { value: 'all', label: 'Tất cả' },
              { value: 'under-500k', label: '< 500k' },
              { value: '500k-1m', label: '500k-1M' },
              { value: '1m-2m', label: '1M-2M' },
              { value: 'over-2m', label: '> 2M' },
            ].map((filter) => (
              <TouchableOpacity
                key={filter.value}
                style={[styles.priceFilterChip, priceRange === filter.value && styles.priceFilterChipActive]}
                onPress={() => setPriceRange(filter.value)}
              >
                <Text style={[styles.priceFilterText, priceRange === filter.value && styles.priceFilterTextActive]}>
                  {filter.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Active Filters & Clear */}
        {hasActiveFilters && (
          <View style={styles.activeFiltersRow}>
            <Text style={styles.activeFiltersLabel}>Bộ lọc đang áp dụng:</Text>
            <TouchableOpacity style={styles.clearFiltersBtn} onPress={clearFilters}>
              <Ionicons name="close-circle" size={16} color="#EF4444" />
              <Text style={styles.clearFiltersText}>Xóa bộ lọc</Text>
        </TouchableOpacity>
          </View>
        )}

        {/* Results Count */}
        <View style={styles.resultsCount}>
          <Text style={styles.resultsCountText}>
            Hiển thị <Text style={styles.resultsCountBold}>{filteredPackages.length}</Text> trong tổng số{' '}
            <Text style={styles.resultsCountBold}>{packages.length}</Text> gói
          </Text>
        </View>
      </View>

      {/* Packages List */}
      <FlatList
        data={filteredPackages}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="medical-outline" size={64} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>
              {packages.length === 0 ? 'Chưa có gói nào' : 'Không tìm thấy gói'}
            </Text>
            <Text style={styles.emptyText}>
              {packages.length === 0
                ? 'Hiện tại chưa có gói dịch vụ nào khả dụng'
                : 'Không có gói nào phù hợp với tiêu chí tìm kiếm'}
            </Text>
            {hasActiveFilters && (
              <TouchableOpacity style={styles.emptyButton} onPress={clearFilters}>
                <Text style={styles.emptyButtonText}>Xóa bộ lọc</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const priceNum = Number(item.price_vnd ?? item.price ?? 0)
          const priceText = isNaN(priceNum) ? '—' : formatPrice(priceNum)
          const isLab = item._packageType === 'lab'
          const itemIcon = isLab ? 'flask-outline' : 'heart-outline'
          const itemColor = isLab ? '#0EA5E9' : '#10B981'
          
    return (
            <TouchableOpacity
              style={styles.packageCard}
              onPress={() => handleBookPackage(item)}
              activeOpacity={0.7}
            >
              {/* Icon Section */}
              <View style={[styles.packageIconContainer, { backgroundColor: itemColor + '20' }]}>
                <Ionicons name={itemIcon} size={40} color={itemColor} />
                {item.is_active !== false && (
                  <View style={styles.activeBadge}>
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <Text style={styles.activeBadgeText}>Hoạt động</Text>
                  </View>
                )}
              </View>

              {/* Content */}
              <View style={styles.packageContent}>
                <View style={styles.packageHeader}>
                  <Text style={styles.packageCode}>{item.code || 'Gói'}</Text>
                  {isLab && (
                    <View style={[styles.typeBadge, { backgroundColor: '#0EA5E920' }]}>
                      <Ionicons name="flask" size={12} color="#0EA5E9" />
                      <Text style={[styles.typeBadgeText, { color: '#0EA5E9' }]}>Xét nghiệm</Text>
                    </View>
                  )}
                  {!isLab && (
                    <View style={[styles.typeBadge, { backgroundColor: '#10B98120' }]}>
                      <Ionicons name="heart" size={12} color="#10B981" />
                      <Text style={[styles.typeBadgeText, { color: '#10B981' }]}>Khám sức khỏe</Text>
                    </View>
                  )}
          {item.is_active === false && (
                    <View style={styles.inactiveBadge}>
                      <Text style={styles.inactiveBadgeText}>Ngừng</Text>
            </View>
          )}
        </View>
                <Text style={styles.packageName} numberOfLines={2}>{item.name}</Text>
                {item.description && (
                  <Text style={styles.packageDesc} numberOfLines={3}>{item.description}</Text>
                )}
                <View style={styles.packageFooter}>
                  <Text style={styles.packagePrice}>{priceText}</Text>
          <TouchableOpacity 
                    style={[styles.bookButton, { backgroundColor: itemColor }]}
                    onPress={() => handleBookPackage(item)}
                  >
                    <Ionicons name="calendar" size={16} color="white" />
                    <Text style={styles.bookButtonText}>Đặt lịch</Text>
          </TouchableOpacity>
        </View>
      </View>
            </TouchableOpacity>
          )
        }}
      />

      {/* Booking Modal */}
      <Modal
        visible={showBookingModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          setShowBookingModal(false)
          setBookingPackage(null)
          setPackagePayment(null)
          setPaymentConfirmed(false)
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <LinearGradient
              colors={bookingPackage?._packageType === 'lab' ? ['#0EA5E9', '#7C3AED'] : ['#10B981', '#059669']}
              style={styles.modalHeader}
            >
              <View style={styles.modalHeaderContent}>
                <Ionicons 
                  name={bookingPackage?._packageType === 'lab' ? 'flask-outline' : 'heart-outline'} 
                  size={24} 
                  color="white" 
                />
                <Text style={styles.modalTitle}>
                  Đặt lịch {bookingPackage?._packageType === 'lab' ? 'xét nghiệm' : 'khám sức khỏe'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setShowBookingModal(false)
                  setBookingPackage(null)
                  setPackagePayment(null)
                  setPaymentConfirmed(false)
                }}
              >
                <Ionicons name="close" size={24} color="white" />
              </TouchableOpacity>
            </LinearGradient>

            <ScrollView 
              style={styles.modalBody} 
              contentContainerStyle={styles.modalBodyContent}
              showsVerticalScrollIndicator={true}
            >
              {bookingPackage && (
                <View style={styles.selectedPackageInfo}>
                  <Text style={styles.selectedPackageLabel}>Gói đã chọn:</Text>
                  <Text style={styles.selectedPackageName}>{bookingPackage.name}</Text>
                  <Text style={styles.selectedPackagePrice}>
                    {formatPrice(bookingPackage.price || 0)}
                  </Text>
                </View>
              )}

              {!packagePayment ? (
                <>
                  {/* Date Selection */}
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Chọn ngày</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateGrid}>
                      {availableDates.map((date) => (
                        <TouchableOpacity
                          key={date.iso}
                          style={[styles.modalDateChip, selectedDate === date.iso && styles.modalDateChipActive]}
                          onPress={() => {
                            setSelectedDate(date.iso)
                            setSelectedTime('')
                          }}
                        >
                          <Text style={[styles.modalDateDayName, selectedDate === date.iso && styles.modalDateDayNameActive]}>
                            {date.dayName}
                          </Text>
                          <Text style={[styles.modalDateDayNumber, selectedDate === date.iso && styles.modalDateDayNumberActive]}>
                            {date.dayNumber}
                          </Text>
                          <Text style={[styles.modalDateLabel, selectedDate === date.iso && styles.modalDateLabelActive]}>
                            {date.label}
                          </Text>
        </TouchableOpacity>
                      ))}
                    </ScrollView>
      </View>

                  {/* Time Selection */}
                  {selectedDate && (
                    <View style={styles.modalSection}>
                      <Text style={styles.modalSectionTitle}>Chọn giờ thực hiện</Text>
                      <View style={styles.timeGrid}>
                        {availableTimes.map((slot) => (
                          <TouchableOpacity
                            key={slot.value}
                            style={[styles.modalTimeChip, selectedTime === slot.value && styles.modalTimeChipActive]}
                            onPress={() => setSelectedTime(slot.value)}
                          >
                            <Text style={[styles.modalTimeText, selectedTime === slot.value && styles.modalTimeTextActive]}>
                              {slot.label}
                            </Text>
                          </TouchableOpacity>
                        ))}
              </View>
            </View>
          )}

                  {/* Actions */}
                  <View style={styles.modalActions}>
                    <TouchableOpacity
                      style={styles.modalCancelBtn}
                      onPress={() => {
                        setShowBookingModal(false)
                        setBookingPackage(null)
                        setPackagePayment(null)
                        setPaymentConfirmed(false)
                        setSelectedTime('')
                      }}
                      disabled={bookingLoading}
                    >
                      <Text style={styles.modalCancelText}>Hủy</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.modalConfirmBtn, (!selectedDate || !selectedTime || bookingLoading) && styles.modalConfirmBtnDisabled]}
                      onPress={handleConfirmBooking}
                      disabled={!selectedDate || !selectedTime || bookingLoading}
                    >
                      {bookingLoading ? (
                        <ActivityIndicator color="white" />
                      ) : (
                        <Text style={styles.modalConfirmText}>Xác nhận & tạo QR</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <View style={styles.paymentContainer}>
                  {paymentConfirmed ? (
                    <View style={styles.paymentConfirmed}>
                      <Ionicons name="checkmark-circle" size={48} color="#10B981" />
                      <Text style={styles.paymentConfirmedText}>
                        Đã nhận thanh toán - đang mở phiếu hẹn...
                      </Text>
                    </View>
                  ) : (
                    <>
                      <View style={styles.paymentStepInfo}>
                        <Text style={styles.paymentStepLabel}>Bước 2/2</Text>
                        <Text style={styles.paymentStepTitle}>Quét QR để hoàn tất</Text>
                        <Text style={styles.paymentStepDesc}>
                          Hệ thống tự động kiểm tra mỗi 5 giây và sẽ chuyển tới phiếu đặt khi nhận được tiền.
                        </Text>
                      </View>

                      {packagePayment.qrCode && (
                        <Image
                          source={{ uri: packagePayment.qrCode }}
                          style={styles.qrCode}
                        />
                      )}

                      <View style={styles.paymentInfo}>
                        <Text style={styles.paymentInfoText}>
                          Số tiền: <Text style={styles.paymentInfoBold}>
                            {new Intl.NumberFormat('vi-VN').format(packagePayment.amount || 0)} đ
                          </Text>
                        </Text>
                        {packagePayment.accountNumber && (
                          <Text style={styles.paymentInfoText}>
                            STK: <Text style={styles.paymentInfoMono}>{packagePayment.accountNumber}</Text>
                          </Text>
                        )}
                        {packagePayment.accountName && (
                          <Text style={styles.paymentInfoText}>
                            Chủ TK: <Text style={styles.paymentInfoBold}>{packagePayment.accountName}</Text>
                          </Text>
                        )}
                        {packagePayment.invoiceCode && (
                          <Text style={styles.paymentInfoText}>
                            Nội dung: <Text style={styles.paymentInfoMono}>{packagePayment.invoiceCode}</Text>
                          </Text>
                        )}
              </View>

                      {checkingPayment && (
                        <View style={styles.checkingContainer}>
                          <ActivityIndicator size="small" color={bookingPackage?._packageType === 'lab' ? '#0EA5E9' : '#10B981'} />
                          <Text style={styles.checkingText}>Đang kiểm tra thanh toán...</Text>
            </View>
          )}

                      <TouchableOpacity
                        style={styles.changeDateTimeBtn}
                        onPress={() => setPackagePayment(null)}
                      >
                        <Text style={styles.changeDateTimeText}>Chọn lại ngày giờ</Text>
                      </TouchableOpacity>
                    </>
                  )}
            </View>
          )}
        </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748B',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center', 
    padding: 20,
    backgroundColor: '#F8FAFC',
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 24,
  },
  errorButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0EA5E9',
  },
  errorButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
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
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  iconContainer: {
    width: 56,
    height: 56, 
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: 'white',
    marginBottom: 4,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    fontWeight: '500',
  },
  tabContainer: {
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 12,
  },
  tabScrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tab: {
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    marginRight: 8,
  },
  tabActive: {
    backgroundColor: '#F0F9FF',
    borderColor: '#0EA5E9',
  },
  tabIcon: {
    marginRight: 6,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#0EA5E9',
    fontWeight: '700',
  },
  filtersSection: {
    backgroundColor: 'white', 
    padding: 16,
    borderBottomWidth: 1, 
    borderBottomColor: '#E2E8F0',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12, 
    paddingHorizontal: 16,
    height: 48,
    marginBottom: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1E293B',
  },
  filterRow: {
    marginBottom: 12, 
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 8,
  },
  priceFilters: {
    gap: 8,
  },
  priceFilterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    marginRight: 8,
  },
  priceFilterChipActive: {
    backgroundColor: '#0EA5E9',
    borderColor: '#0EA5E9',
  },
  priceFilterText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  priceFilterTextActive: {
    color: 'white',
  },
  activeFiltersRow: {
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginBottom: 12,
  },
  activeFiltersLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  clearFiltersBtn: {
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 4,
  },
  clearFiltersText: {
    fontSize: 13,
    color: '#EF4444',
    fontWeight: '600',
  },
  resultsCount: {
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
  listContent: {
    padding: 16,
    paddingBottom: 24,
  },
  emptyContainer: {
    padding: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 24,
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
  packageCard: {
    backgroundColor: 'white', 
    borderRadius: 20,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  packageIconContainer: {
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  activeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
  },
  packageContent: {
    padding: 16,
  },
  packageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  packageCode: {
    fontSize: 12,
    color: '#0EA5E9',
    fontWeight: '700',
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  inactiveBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  inactiveBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E11D48',
  },
  packageName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
    lineHeight: 24,
  },
  packageDesc: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 12, 
    lineHeight: 20,
  },
  packageFooter: {
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
  },
  packagePrice: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0EA5E9',
  },
  bookButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  bookButtonText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 28,
    width: '100%',
    maxWidth: 500,
    maxHeight: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },
  modalHeader: {
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.2)',
  },
  modalHeaderContent: {
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 10,
    flex: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
    flex: 1,
  },
  modalBody: {
    maxHeight: 500,
  },
  modalBodyContent: {
    padding: 20,
    paddingBottom: 30,
  },
  selectedPackageInfo: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  selectedPackageLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 6,
    fontWeight: '600',
  },
  selectedPackageName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
  },
  selectedPackagePrice: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0EA5E9',
  },
  modalSection: {
    marginBottom: 24,
  },
  modalSectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 12,
  },
  dateGrid: {
    gap: 10,
  },
  modalDateChip: {
    width: 90,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    marginRight: 10,
  },
  modalDateChipActive: {
    backgroundColor: '#0EA5E9', 
    borderColor: '#0EA5E9',
    shadowColor: '#0EA5E9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  modalDateDayName: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 4,
  },
  modalDateDayNameActive: {
    color: 'white',
  },
  modalDateDayNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 4,
  },
  modalDateDayNumberActive: {
    color: 'white',
  },
  modalDateLabel: {
    fontSize: 10,
    color: '#94A3B8',
  },
  modalDateLabelActive: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  modalTimeChip: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    minWidth: 100,
  },
  modalTimeChipActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  modalTimeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
  },
  modalTimeTextActive: {
    color: 'white',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    backgroundColor: 'white',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#64748B',
  },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#0EA5E9',
    alignItems: 'center',
    shadowColor: '#0EA5E9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  modalConfirmBtnDisabled: {
    opacity: 0.5,
  },
  modalConfirmText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  paymentContainer: {
    marginTop: 20,
    paddingBottom: 20,
  },
  paymentStepInfo: {
    backgroundColor: '#F0FDF4',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: '#10B981',
  },
  paymentStepLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
    fontWeight: '600',
  },
  paymentStepTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  paymentStepDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
  },
  qrCode: {
    width: 240,
    height: 240,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: '#E2E8F0',
    backgroundColor: 'white',
    marginBottom: 20,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  paymentInfo: {
    width: '100%',
    gap: 10,
    marginBottom: 16,
    paddingHorizontal: 12,
  },
  paymentInfoText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
  },
  paymentInfoBold: {
    fontWeight: '700',
    color: '#1E293B',
  },
  paymentInfoMono: {
    fontFamily: 'monospace',
    fontWeight: '600',
    color: '#1E293B',
    fontSize: 12,
  },
  checkingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  checkingText: {
    fontSize: 12,
    color: '#64748B',
  },
  changeDateTimeBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    backgroundColor: 'white',
    alignItems: 'center',
  },
  changeDateTimeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  paymentConfirmed: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F0FDF4',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#10B981',
  },
  paymentConfirmedText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10B981',
    marginTop: 12,
    textAlign: 'center',
  },
})

export default LabPackagesScreen
