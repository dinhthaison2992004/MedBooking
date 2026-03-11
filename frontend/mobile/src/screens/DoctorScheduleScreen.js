// Màn hình đặt lịch khám bác sĩ - Logic giống web, UI mobile-friendly
import React, { useEffect, useState, useMemo, useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  ScrollView,
  Image,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { scheduleService, bookingService } from '../services/api'
import AsyncStorage from '@react-native-async-storage/async-storage'

const pad = (n) => (n < 10 ? `0${n}` : `${n}`)

// Helper function to convert Date to ISO string without timezone issues
const dateToISOString = (date) => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  return `${year}-${pad(month)}-${pad(day)}`
}

// Helper function to format date from ISO string without timezone issues
const formatDateFromISO = (isoString) => {
  if (!isoString) return 'N/A'
  const [year, month, day] = isoString.split('-').map(Number)
  const date = new Date(year, month - 1, day) // Create date in local timezone
  const dayNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
  const monthNames = ['tháng 1', 'tháng 2', 'tháng 3', 'tháng 4', 'tháng 5', 'tháng 6', 
                      'tháng 7', 'tháng 8', 'tháng 9', 'tháng 10', 'tháng 11', 'tháng 12']
  return `${dayNames[date.getDay()]}, ${day} ${monthNames[month - 1]}, ${year}`
}

const getMonday = (d) => {
  const date = new Date(d)
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  date.setDate(date.getDate() + diff)
  date.setHours(0, 0, 0, 0)
  return date
}

const datesFromMonday = (baseMonday, days = 7) => {
  const base = new Date(baseMonday)
  const out = []
  for (let i = 0; i < days; i++) {
    const d = new Date(base)
    d.setDate(base.getDate() + i)
    const year = d.getFullYear()
    const month = d.getMonth() + 1
    const day = d.getDate()
    const dow = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()]
    // Create ISO string directly from local date components to avoid timezone issues
    const iso = `${year}-${pad(month)}-${pad(day)}`
    out.push({
      iso: iso,
      label: `${dow} (${pad(day)}/${pad(month)}/${year})`,
      shortLabel: `${dow} ${pad(day)}/${pad(month)}`,
      date: d
    })
  }
  return out
}

const DoctorScheduleScreen = ({ route, navigation }) => {
  const { doctorId, doctorName } = route.params || {}
  const [monday, setMonday] = useState(getMonday(new Date()))
  const [dates, setDates] = useState(datesFromMonday(getMonday(new Date()), 7))
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [showPayment, setShowPayment] = useState(false)
  const [booking, setBooking] = useState(false)
  const [sepayPayment, setSepayPayment] = useState(null)
  const [checkingPayment, setCheckingPayment] = useState(false)
  const [paymentConfirmed, setPaymentConfirmed] = useState(false)

  // Load slots
  useEffect(() => {
    const load = async () => {
      if (!doctorId) return
        setLoading(true)
      try {
        const monIso = dateToISOString(monday)
        const sun = new Date(monday)
        sun.setDate(sun.getDate() + 6)
        const sunIso = dateToISOString(sun)
        const data = await scheduleService.getPublicSlots(doctorId, monIso, sunIso)
        setSlots(Array.isArray(data) ? data : [])
        setDates(datesFromMonday(monday, 7))
        setSelectedDate(null) // Reset selected date when week changes
      } catch (e) {
        console.error('Error loading slots:', e)
        setError(e.response?.data?.message || 'Không thể tải lịch khám')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [doctorId, monday])

  const weekLabel = (() => {
    const dows = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
    const mon = new Date(monday)
    const sun = new Date(monday)
    sun.setDate(sun.getDate() + 6)
    return `${dows[mon.getDay()]} (${pad(mon.getDate())}/${pad(mon.getMonth() + 1)}/${mon.getFullYear()}) - ${dows[sun.getDay()]} (${pad(sun.getDate())}/${pad(sun.getMonth() + 1)}/${sun.getFullYear()})`
  })()

  const slotsByDate = useMemo(() => {
    const map = {}
    for (const s of slots) {
      const d = new Date(s.start_at)
      // Use local date components to avoid timezone issues
      const iso = dateToISOString(d)
      const start = `${pad(d.getHours())}:${pad(d.getMinutes())}`
      const de = new Date(s.end_at)
      const end = `${pad(de.getHours())}:${pad(de.getMinutes())}`
      map[iso] = map[iso] || []
      map[iso].push({
        id: s.id,
        start,
        end,
        range: `${start} - ${end}`,
        start_at: s.start_at,
        end_at: s.end_at,
        status: s.status
      })
    }
    for (const k in map) {
      map[k].sort((a, b) => a.start.localeCompare(b.start))
    }
    return map
  }, [slots])

  // Check if slot is in the past
  const isSlotTimePassed = (slotStartAt, dateIso) => {
    if (!slotStartAt) return false
    const slotTime = new Date(slotStartAt)
    const now = new Date()
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const slotDate = new Date(dateIso)
    slotDate.setHours(0, 0, 0, 0)
    
    if (slotDate.getTime() === today.getTime() && slotTime < now) {
      return true
    }
    
    if (slotDate < today) {
      return true
    }
    
    return false
  }

  // Get available slots for selected date
  const availableSlots = useMemo(() => {
    if (!selectedDate) return []
    const dateSlots = slotsByDate[selectedDate] || []
    return dateSlots.filter(slot => {
      const isPast = isSlotTimePassed(slot.start_at, selectedDate)
      const isClosed = slot.status === 'closed' || slot.status === 'blocked'
      return !isPast && !isClosed
    })
  }, [selectedDate, slotsByDate])

  const goToPreviousWeek = () => {
    const prevMonday = new Date(monday)
    prevMonday.setDate(prevMonday.getDate() - 7)
    setMonday(prevMonday)
  }

  const goToNextWeek = () => {
    const nextMonday = new Date(monday)
    nextMonday.setDate(nextMonday.getDate() + 7)
    setMonday(nextMonday)
  }

  const goToCurrentWeek = () => {
    setMonday(getMonday(new Date()))
  }

  const handleDateSelect = (dateIso) => {
    if (selectedDate === dateIso) {
      setSelectedDate(null)
    } else {
      setSelectedDate(dateIso)
    }
  }

  const handleSlotSelect = (slot) => {
    if (!slot || !slot.id) {
      Alert.alert('Lỗi', 'Không thể chọn giờ này')
      return
    }
    setSelectedSlot({ 
      date: selectedDate, 
      range: slot.range || `${slot.start} - ${slot.end}`, 
      id: slot.id 
    })
    setSepayPayment(null)
    setPaymentConfirmed(false)
    setShowPayment(true)
  }

  const checkSepayStatus = useCallback(async ({ silent = false, skipLoader = false } = {}) => {
    if (!sepayPayment?.appointmentId) return
    try {
      if (!skipLoader) setCheckingPayment(true)
      const res = await bookingService.getAppointment(sepayPayment.appointmentId)
      const status = res?.status
      if (status === 'confirmed') {
        setPaymentConfirmed(true)
        await AsyncStorage.setItem('lastBooking', JSON.stringify({ appointmentId: sepayPayment.appointmentId, method: 'SEPAY' }))
        navigation.navigate('Main', {
          screen: 'Appointments',
          params: { focusAppointmentId: sepayPayment.appointmentId }
        })
        setShowPayment(false)
        return
      }
      if (!silent) {
        Alert.alert('Thông báo', 'Thanh toán chưa được ghi nhận. Vui lòng thử lại sau ít phút.')
      }
    } catch (e) {
      if (!silent) {
        const msg = e.response?.data?.message || e.message || 'Không kiểm tra được trạng thái thanh toán'
        Alert.alert('Lỗi', msg)
      }
    } finally {
      if (!skipLoader) setCheckingPayment(false)
    }
  }, [sepayPayment, navigation])

  useEffect(() => {
    if (!sepayPayment?.appointmentId || paymentConfirmed) return
    const interval = setInterval(() => {
      checkSepayStatus({ silent: true, skipLoader: true })
    }, 5000)

    checkSepayStatus({ silent: true, skipLoader: true })

    return () => clearInterval(interval)
  }, [sepayPayment?.appointmentId, paymentConfirmed, checkSepayStatus])

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0EA5E9" />
        <Text style={styles.loadingText}>Đang tải lịch khám...</Text>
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
        colors={['#0EA5E9', '#7C3AED']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <View style={styles.iconContainer}>
              <Ionicons name="calendar" size={28} color="white" />
        </View>
            <Text style={styles.headerTitle}>Đặt lịch khám</Text>
        {doctorName && (
          <Text style={styles.headerSubtitle}>{doctorName}</Text>
        )}
        </View>
          <View style={{ width: 24 }} />
        </View>
        <Text style={styles.weekLabel}>{weekLabel}</Text>
      </LinearGradient>

      {/* Week Navigation */}
      <View style={styles.weekNav}>
        <TouchableOpacity style={styles.weekNavButton} onPress={goToPreviousWeek}>
          <Ionicons name="chevron-back" size={20} color="#64748B" />
          <Text style={styles.weekNavText}>Tuần trước</Text>
                  </TouchableOpacity>
        <TouchableOpacity style={[styles.weekNavButton, styles.weekNavButtonActive]} onPress={goToCurrentWeek}>
          <Text style={[styles.weekNavText, styles.weekNavTextActive]}>Tuần này</Text>
              </TouchableOpacity>
        <TouchableOpacity style={styles.weekNavButton} onPress={goToNextWeek}>
          <Text style={styles.weekNavText}>Tuần sau</Text>
          <Ionicons name="chevron-forward" size={20} color="#64748B" />
        </TouchableOpacity>
        </View>

      {/* Dates List */}
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {dates.map((date) => {
          const dateSlots = slotsByDate[date.iso] || []
          const hasSlots = dateSlots.length > 0
          const isSelected = selectedDate === date.iso
          const availableCount = dateSlots.filter(slot => {
            const isPast = isSlotTimePassed(slot.start_at, date.iso)
            const isClosed = slot.status === 'closed' || slot.status === 'blocked'
            return !isPast && !isClosed
          }).length

          return (
            <View key={date.iso} style={styles.dateCard}>
              <TouchableOpacity
                style={[styles.dateCardHeader, isSelected && styles.dateCardHeaderActive]}
                onPress={() => handleDateSelect(date.iso)}
                activeOpacity={0.7}
              >
                <View style={styles.dateCardHeaderLeft}>
                  <Ionicons 
                    name={isSelected ? "calendar" : "calendar-outline"} 
                    size={24} 
                    color={isSelected ? "white" : "#0EA5E9"} 
                  />
                  <View style={styles.dateCardHeaderText}>
                    <Text style={[styles.dateCardDayName, isSelected && styles.dateCardDayNameActive]}>
                      {date.label.split(' ')[0]}
                  </Text>
                    <Text style={[styles.dateCardDate, isSelected && styles.dateCardDateActive]}>
                      {date.shortLabel}
                  </Text>
                </View>
                </View>
                {hasSlots && (
                  <View style={[styles.slotCountBadge, isSelected && styles.slotCountBadgeActive]}>
                    <Text style={[styles.slotCountText, isSelected && styles.slotCountTextActive]}>
                      {availableCount} giờ trống
                    </Text>
              </View>
            )}
                <Ionicons 
                  name={isSelected ? "chevron-up" : "chevron-down"} 
                  size={20} 
                  color={isSelected ? "white" : "#64748B"} 
                />
              </TouchableOpacity>

              {/* Available Slots */}
              {isSelected && hasSlots && (
                <View style={styles.slotsContainer}>
                  {availableSlots.length > 0 ? (
                    <View style={styles.slotsGrid}>
                      {availableSlots.map((slot) => (
              <TouchableOpacity
                          key={slot.id}
                          style={styles.slotButton}
                          onPress={() => handleSlotSelect(slot)}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="time-outline" size={16} color="white" style={{ marginRight: 6 }} />
                          <Text style={styles.slotButtonText}>{slot.range}</Text>
              </TouchableOpacity>
                      ))}
            </View>
                  ) : (
                    <View style={styles.noSlotsContainer}>
                      <View style={styles.noSlotsContent}>
                        <Ionicons name="time-outline" size={32} color="#CBD5E1" />
                        <Text style={styles.noSlotsText}>Không còn giờ trống trong ngày này</Text>
          </View>
        </View>
                  )}
        </View>
      )}
            </View>
          )
        })}

        {slots.length === 0 && (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyContent}>
              <Ionicons name="calendar-outline" size={64} color="#CBD5E1" />
              <Text style={styles.emptyText}>Chưa có lịch trống trong tuần này</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Payment Modal */}
      <Modal
        visible={showPayment}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          setShowPayment(false)
          setSepayPayment(null)
          setPaymentConfirmed(false)
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <LinearGradient
              colors={['#0EA5E9', '#7C3AED']}
              style={styles.modalHeader}
            >
              <View style={styles.modalHeaderContent}>
                <Ionicons name="card" size={24} color="white" />
            <Text style={styles.modalTitle}>Chọn phương thức thanh toán</Text>
                </View>
            <TouchableOpacity
                onPress={() => {
                  setShowPayment(false)
                  setSepayPayment(null)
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
              {selectedSlot && selectedSlot.id ? (
                <View style={styles.selectedSlotInfo}>
                  <Text style={styles.selectedSlotLabel}>Thời gian đã chọn:</Text>
                  <Text style={styles.selectedSlotDate}>
                    {selectedSlot.date ? formatDateFromISO(selectedSlot.date) : 'N/A'}
                  </Text>
                  <Text style={styles.selectedSlotTime}>{selectedSlot.range || 'N/A'}</Text>
                </View>
              ) : null}

              <View style={styles.paymentOptions}>
                {/* BHYT */}
            <TouchableOpacity
              style={styles.paymentOption}
                  onPress={async () => {
                    if (booking || !selectedSlot?.id) return
                    try {
                      setBooking(true)
                      setSepayPayment(null)
                      setPaymentConfirmed(false)
                      await AsyncStorage.removeItem('lastBooking')
                      const res = await bookingService.quickInsurance({ slot_id: selectedSlot.id })
                      const appointment = res?.appointment
                      if (!appointment?.id) throw new Error('Không nhận được mã phiếu đặt')
                      await AsyncStorage.setItem('lastBooking', JSON.stringify({ appointmentId: appointment.id, method: 'BHYT' }))
                      setShowPayment(false)
                      navigation.navigate('Main', {
                        screen: 'Appointments',
                        params: { focusAppointmentId: appointment.id }
                      })
                    } catch (e) {
                      const msg = e.response?.data?.message || e.message || 'Đặt lịch thất bại'
                      if (e.response?.status === 400 && msg.toLowerCase().includes('hồ sơ')) {
                        Alert.alert('Thông báo', msg, [
                          { text: 'Hủy', style: 'cancel' },
                          { text: 'Cập nhật hồ sơ', onPress: () => {
                            setShowPayment(false)
                            navigation.navigate('Main', { screen: 'Profile' })
                          }}
                        ])
                      } else {
                        Alert.alert('Lỗi', msg)
                      }
                    } finally {
                      setBooking(false)
                    }
                  }}
                  disabled={booking || !selectedSlot?.id}
                >
                  <Ionicons name="shield-checkmark" size={24} color="#0EA5E9" />
                  <View style={styles.paymentOptionInfo}>
                    <Text style={styles.paymentOptionTitle}>BHYT (Bảo hiểm y tế)</Text>
              </View>
                  {booking && <ActivityIndicator size="small" color="#0EA5E9" />}
            </TouchableOpacity>

                {/* Sepay */}
            <TouchableOpacity
              style={styles.paymentOption}
                  onPress={async () => {
                    if (booking || !selectedSlot?.id) return
                    try {
                      setBooking(true)
                      setSepayPayment(null)
                      setPaymentConfirmed(false)
                      const res = await bookingService.bookWithSepay({ slot_id: selectedSlot.id })
                      const payment = res?.payment
                      const appointment = res?.appointment
                      if (!payment || !appointment?.id) {
                        throw new Error('Không tạo được mã thanh toán')
                      }
                      setSepayPayment({
                        appointmentId: appointment.id,
                        qrCode: payment.qr_data_url || payment.qr_code,
                        amount: payment.amount || res?.invoice?.total_amount,
                        accountNumber: payment.account_number,
                        accountName: payment.account_name,
                        invoiceCode: res?.invoice?.code || payment.content
                      })
                    } catch (e) {
                      const msg = e.response?.data?.message || e.message || 'Không tạo được thanh toán Sepay'
                      Alert.alert('Lỗi', msg)
                    } finally {
                      setBooking(false)
                    }
                  }}
                  disabled={booking || !selectedSlot?.id}
                >
                  <Ionicons name="card" size={24} color="#10B981" />
                  <View style={styles.paymentOptionInfo}>
                    <Text style={styles.paymentOptionTitle}>Thanh toán ngân hàng</Text>
                    <Text style={styles.paymentOptionSubtitle}>QR Sepay - 100.000 đ</Text>
              </View>
                  {booking && <ActivityIndicator size="small" color="#10B981" />}
            </TouchableOpacity>
              </View>

              {/* Sepay QR Code */}
              {sepayPayment && (
                <View style={styles.sepayContainer}>
                  {paymentConfirmed ? (
                    <View style={styles.paymentConfirmed}>
                      <Ionicons name="checkmark-circle" size={48} color="#10B981" />
                      <Text style={styles.paymentConfirmedText}>
                        Đã nhận thanh toán - đang mở phiếu hẹn...
                      </Text>
                    </View>
                  ) : (
                    <>
                      <Text style={styles.sepayTitle}>Quét QR để thanh toán</Text>
                      {sepayPayment.qrCode && (
                        <Image
                          source={{ uri: sepayPayment.qrCode }}
                          style={styles.qrCode}
                        />
                      )}
                      <View style={styles.sepayInfo}>
                        <Text style={styles.sepayInfoText}>
                          Số tiền: <Text style={styles.sepayInfoBold}>
                            {new Intl.NumberFormat('vi-VN').format(sepayPayment.amount || 100000)} đ
                          </Text>
                        </Text>
                        {sepayPayment.accountNumber && (
                          <Text style={styles.sepayInfoText}>
                            STK: <Text style={styles.sepayInfoMono}>{sepayPayment.accountNumber}</Text>
                          </Text>
                        )}
                        {sepayPayment.accountName && (
                          <Text style={styles.sepayInfoText}>
                            Chủ TK: <Text style={styles.sepayInfoBold}>{sepayPayment.accountName}</Text>
                          </Text>
                        )}
                        {sepayPayment.invoiceCode && (
                          <Text style={styles.sepayInfoText}>
                            Nội dung: <Text style={styles.sepayInfoMono}>{sepayPayment.invoiceCode}</Text>
                          </Text>
                        )}
                      </View>
                      <Text style={styles.sepayHint}>
                        Hệ thống tự động kiểm tra thanh toán mỗi 5 giây. Khi nhận được tiền, chúng tôi sẽ tự động mở phiếu hẹn.
                      </Text>
                      {checkingPayment && (
                        <ActivityIndicator size="small" color="#10B981" style={styles.checkingIndicator} />
                      )}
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
    paddingBottom: 18,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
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
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
    marginBottom: 2,
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.95)',
    fontWeight: '500',
  },
  weekLabel: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    fontWeight: '500',
  },
  weekNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  weekNavButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    gap: 6,
  },
  weekNavButtonActive: {
    backgroundColor: '#0EA5E9',
    borderColor: '#0EA5E9',
    shadowColor: '#0EA5E9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  weekNavText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  weekNavTextActive: {
    color: 'white',
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  dateCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  dateCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#F8FAFC',
  },
  dateCardHeaderActive: {
    backgroundColor: '#0EA5E9',
  },
  dateCardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  dateCardHeaderText: {
    flex: 1,
  },
  dateCardDayName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 2,
  },
  dateCardDayNameActive: {
    color: 'white',
  },
  dateCardDate: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  dateCardDateActive: {
    color: 'rgba(255, 255, 255, 0.95)',
  },
  slotCountBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#E0F2FE',
    marginRight: 8,
  },
  slotCountBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  slotCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0EA5E9',
  },
  slotCountTextActive: {
    color: 'white',
  },
  slotsContainer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  slotButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#0EA5E9',
    shadowColor: '#0EA5E9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  slotButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: 'white',
    letterSpacing: 0.3,
  },
  noSlotsContainer: {
    padding: 24,
  },
  noSlotsText: {
    marginTop: 12,
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
  },
  emptyContainer: {
    padding: 50,
  },
  emptyContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 16,
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 22,
  },
  noSlotsContent: {
    alignItems: 'center',
    justifyContent: 'center',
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
  selectedSlotInfo: {
    backgroundColor: '#F0F9FF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#0EA5E9',
    shadowColor: '#0EA5E9',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  selectedSlotLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 6,
    fontWeight: '600',
  },
  selectedSlotDate: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  selectedSlotTime: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0EA5E9',
  },
  paymentOptions: {
    gap: 10,
    marginBottom: 20,
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    backgroundColor: 'white',
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  paymentOptionInfo: {
    flex: 1,
  },
  paymentOptionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 2,
  },
  paymentOptionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  sepayContainer: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    alignItems: 'center',
    width: '100%',
  },
  sepayTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 18,
    textAlign: 'center',
  },
  qrCode: {
    width: 220,
    height: 220,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: '#E2E8F0',
    backgroundColor: 'white',
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sepayInfo: {
    width: '100%',
    gap: 10,
    marginBottom: 14,
    paddingHorizontal: 12,
  },
  sepayInfoText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
  },
  sepayInfoBold: {
    fontWeight: '700',
    color: '#1E293B',
  },
  sepayInfoMono: {
    fontFamily: 'monospace',
    fontWeight: '600',
    color: '#1E293B',
    fontSize: 12,
  },
  sepayHint: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 16,
    paddingHorizontal: 12,
  },
  checkingIndicator: {
    marginTop: 12,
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

export default DoctorScheduleScreen
