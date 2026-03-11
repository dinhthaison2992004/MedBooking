// Màn hình Danh sách phiếu khám bệnh
import React, { useEffect, useMemo, useState, useCallback } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Linking,
  Alert,
  TextInput
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useIsFocused } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import { patientService } from '../services/api'

const AppointmentsScreen = ({ navigation, route }) => {
  const [selectedTab, setSelectedTab] = useState('upcoming') // upcoming, processing, completed, cancelled
  const [visibleReceipt, setVisibleReceipt] = useState(false)
  const [activeAppointment, setActiveAppointment] = useState(null)
  const [appointments, setAppointments] = useState({ upcoming: [], processing: [], completed: [], cancelled: [] })
  const isFocused = useIsFocused()
  const [cancelModal, setCancelModal] = useState({ visible: false, appointment: null })
  const [cancelReason, setCancelReason] = useState('')
  const [bankName, setBankName] = useState('')
  const [bankAccountName, setBankAccountName] = useState('')
  const [bankAccountNumber, setBankAccountNumber] = useState('')
  const [cancellingIds, setCancellingIds] = useState([]) // Track appointments being cancelled
  const [pendingCancellingAppointments, setPendingCancellingAppointments] = useState([]) // Store appointments that are being cancelled but not yet in appointments state

  const focusParams = route?.params || {}

  // Generate ticket code from appointment ID
  const generateTicketCode = (id) => {
    const prefix = 'T'
    const date = new Date()
    const dateStr = `${date.getFullYear().toString().slice(-2)}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
    const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase()
    return `${prefix}${dateStr}${randomStr}`
  }

  // Get time period (Buổi sáng/chiều/tối)
  const getTimePeriod = (hour) => {
    if (hour >= 5 && hour < 12) return 'Buổi sáng'
    if (hour >= 12 && hour < 18) return 'Buổi chiều'
    return 'Buổi tối'
  }

  const loadData = useCallback(async () => {
    try {
        const [appointmentRows, packageBookings] = await Promise.all([
          patientService.getAppointments(),
          patientService.getPackageBookings()
        ])
        
        const now = Date.now()
        
        const mapAppointmentItem = (row) => {
          const slot = row.AppointmentSlot || row.slot || {}
          const doctorName = slot?.Doctor?.Profile?.full_name || 'Bác sĩ'
          const doctorPhone = slot?.Doctor?.Profile?.phone || ''
          const specialty = slot?.Doctor?.Specialty?.name || 'Chuyên khoa'
          const roomName = slot?.Room?.name || slot?.Room?.code || '—'
          const startAt = slot?.start_at ? new Date(slot.start_at) : null
          const endAt = slot?.end_at ? new Date(slot.end_at) : null
          const dateStr = startAt ? startAt.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''
          const fullDateStr = startAt ? startAt.toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : ''
          const timeStr = startAt ? startAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''
          const endTimeStr = endAt ? endAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''
          const timeRangeStr = timeStr && endTimeStr ? `${timeStr} - ${endTimeStr}` : timeStr
          const hour = startAt ? startAt.getHours() : 0
          const timePeriod = getTimePeriod(hour)

          // Tính order_no và exam_time từ SlotSeat
          let orderNo = null
          let examTime = null
          const seat = row.SlotSeat
          if (slot && seat && typeof seat.seat_no === 'number') {
            orderNo = seat.seat_no
            if (startAt && endAt) {
              const durationMs = endAt.getTime() - startAt.getTime()
              const cap = slot.capacity || 1
              const intervalMs = durationMs / cap
              const examDate = new Date(startAt.getTime() + intervalMs * (orderNo - 1))
              examTime = examDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
            }
          }

          let method = 'BHYT'
          let paymentStatus = 'paid' // BHYT coi như đã thanh toán
          if (typeof row.reason === 'string' && row.reason.toLowerCase().includes('sepay')) {
            method = 'Sepay'
            // Kiểm tra payment status từ invoice nếu có
            paymentStatus = row.Invoice?.status === 'paid' ? 'paid' : 'unpaid'
          }

          // Lấy thông tin bệnh nhân đầy đủ
          const patientProfile = row.Patient?.Profile || {}
          const patientName = patientProfile.full_name || 'BỆNH NHÂN'
          const patientPhone = patientProfile.phone || ''
          const patientGender = patientProfile.gender || ''
          const patientDob = patientProfile.dob || ''

          return {
            id: row.id,
            type: 'appointment',
            ticketCode: generateTicketCode(row.id),
            patientName: patientName.toUpperCase(),
            patientPhone: patientPhone,
            patientGender: patientGender,
            patientDob: patientDob,
            doctor: doctorName,
            doctorPhone: doctorPhone,
            specialty: specialty,
            roomName: roomName,
            date: dateStr,
            fullDate: fullDateStr,
            time: timeStr,
            timeRange: timeRangeStr,
            endTime: endTimeStr,
            timePeriod: timePeriod,
            orderNo: orderNo,
            examTime: examTime,
            status: row.status,
            refundStatus: row.refund_status,
            method: method,
            paymentStatus: paymentStatus,
            raw: row
          }
        }

        const mapPackageItem = (row) => {
          const appointmentDate = row.appointment_date ? new Date(row.appointment_date) : null
        const dateStr = appointmentDate ? appointmentDate.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''
          const packageName = row.package_info?.name || (row.package_type === 'lab' ? 'Gói xét nghiệm' : 'Gói khám sức khỏe')
          return {
            id: `package_${row.id}`,
            type: 'package',
          ticketCode: generateTicketCode(row.id),
          patientName: row.Patient?.Profile?.full_name?.toUpperCase() || 'BỆNH NHÂN',
            packageName: packageName,
            date: dateStr,
          time: '',
          timePeriod: '',
            status: row.status,
          method: 'Sepay',
          paymentStatus: row.status === 'confirmed' ? 'paid' : 'unpaid',
            raw: row
          }
        }

        const upcoming = []
        const completed = []
        const cancelled = []
        
        // Process appointments
        appointmentRows.forEach((r) => {
          // Bỏ qua các appointment có status pending
          if (r.status === 'pending') {
            return
          }
          const item = mapAppointmentItem(r)
        if (r.status === 'cancelled') { 
          cancelled.push(item)
          return 
        }
        if (r.status === 'completed') { 
          completed.push(item)
          return 
        }
        const slot = r.AppointmentSlot || r.slot || {}
        const startAt = slot?.start_at ? new Date(slot.start_at) : null
        const ts = startAt ? startAt.getTime() : 0
        if (ts >= now) {
          upcoming.push(item)
        } else {
          completed.push(item)
        }
        })
        
        // Process package bookings
        packageBookings.forEach((r) => {
          // Bỏ qua các package booking có status pending
          if (r.status === 'pending') {
            return
          }
          const item = mapPackageItem(r)
        if (r.status === 'cancelled') { 
          cancelled.push(item)
          return 
        }
        if (r.status === 'completed') { 
          completed.push(item)
          return 
        }
          const appointmentDate = r.appointment_date ? new Date(r.appointment_date) : null
          const ts = appointmentDate ? appointmentDate.getTime() : 0
        if (ts >= now) {
          upcoming.push(item)
        } else {
          completed.push(item)
        }
        })
        
        setAppointments({ upcoming, completed, cancelled })
        
        // Clean up cancellingIds: remove items based on their current status
        // - If status is 'cancelled' → remove from cancellingIds (nhân viên đã duyệt hủy, show in "Đã hủy" tab)
        // - If status is 'confirmed' and was in cancellingIds → remove from cancellingIds (nhân viên từ chối, show in "Sắp tới" tab)
        setCancellingIds(prev => {
          // Create maps of all item IDs to their status and refund_status
          const itemStatusMap = new Map()
          const itemRefundStatusMap = new Map()
          upcoming.forEach(item => {
            itemStatusMap.set(item.id, item.status)
            itemRefundStatusMap.set(item.id, item.refundStatus)
          })
          completed.forEach(item => {
            itemStatusMap.set(item.id, item.status)
            itemRefundStatusMap.set(item.id, item.refundStatus)
          })
          cancelled.forEach(item => {
            itemStatusMap.set(item.id, item.status)
            itemRefundStatusMap.set(item.id, item.refundStatus)
          })
          
          // Filter: keep IDs that are still being processed, remove IDs that have been processed
          // Logic:
          // - refund_status = 'pending' → đang chờ nhân viên xử lý → GIỮ trong cancellingIds (show in "Xử lý" tab)
          // - status = 'cancelled' → nhân viên đã duyệt hủy → XÓA khỏi cancellingIds (show in "Đã hủy" tab)
          // - refund_status = 'not_required' và status = 'confirmed' → nhân viên từ chối → XÓA khỏi cancellingIds (show in "Sắp tới" tab)
          return prev.filter(id => {
            const status = itemStatusMap.get(id)
            const refundStatus = itemRefundStatusMap.get(id)
            
            // If item doesn't exist in system, remove it
            if (!status) return false
            
            // If status is 'cancelled', nhân viên đã duyệt hủy → remove from cancellingIds
            // Appointment will show in "Đã hủy" tab
            if (status === 'cancelled') return false
            
            // If refund_status is 'not_required' and status is 'confirmed',
            // nhân viên đã từ chối → remove from cancellingIds
            // Appointment will show in "Sắp tới" tab
            if (refundStatus === 'not_required' && status === 'confirmed') return false
            
            // If refund_status is 'pending', vẫn đang chờ nhân viên xử lý → keep in cancellingIds
            // Appointment will show in "Xử lý" tab
            if (refundStatus === 'pending') return true
            
            // For other cases (refund_status = 'refunded', 'failed', etc.), remove from cancellingIds
            // These are edge cases, but we'll remove them to be safe
            return false
          })
        })
        
        // Clean up pendingCancellingAppointments: remove items that are now in appointments state
        setPendingCancellingAppointments(prev => {
          const allItemIds = new Set([
            ...upcoming.map(item => item.id),
            ...completed.map(item => item.id),
            ...cancelled.map(item => item.id)
          ])
          // Remove items that are now in appointments state (they will be shown from there)
          // Keep items that are still pending (not yet in appointments state)
          return prev.filter(item => !allItemIds.has(item.id))
        })
      } catch (e) {
        console.error('Error loading appointments:', e)
      setAppointments({ upcoming: [], completed: [], cancelled: [] })
    }
  }, [isFocused])

  // Filter processing appointments (those in cancellingIds) using useMemo
  const appointmentsWithProcessing = useMemo(() => {
    // Get all appointments that are in cancellingIds (from upcoming, completed, or cancelled)
    const allItems = [...appointments.upcoming, ...appointments.completed, ...appointments.cancelled]
    
    // Find processing items - these are items that are in cancellingIds
    const processingFromAppointments = allItems.filter(item => {
      // Check if this item's ID is in cancellingIds
      return cancellingIds.includes(item.id)
    })
    
    // Also include pending appointments that are being cancelled but not yet in appointments state
    // Filter out any that are already in processingFromAppointments
    const pendingIds = new Set(processingFromAppointments.map(item => item.id))
    const pendingOnly = pendingCancellingAppointments.filter(item => 
      cancellingIds.includes(item.id) && !pendingIds.has(item.id)
    )
    
    // Combine both sources
    const processing = [...processingFromAppointments, ...pendingOnly]
    
    // Filter out processing items from their original categories
    // This ensures they only appear in the "processing" tab
    const upcomingFiltered = appointments.upcoming.filter(item => !cancellingIds.includes(item.id))
    const completedFiltered = appointments.completed.filter(item => !cancellingIds.includes(item.id))
    const cancelledFiltered = appointments.cancelled.filter(item => !cancellingIds.includes(item.id))
    
    return {
      upcoming: upcomingFiltered,
      processing,
      completed: completedFiltered,
      cancelled: cancelledFiltered
    }
  }, [appointments, cancellingIds, pendingCancellingAppointments])

  useEffect(() => {
    if (isFocused) {
      loadData()
    }
  }, [isFocused, loadData])

  // Polling for status updates when on processing tab or have cancelling appointments
  useEffect(() => {
    // Only poll if screen is focused and (on processing tab OR has cancelling appointments)
    if (!isFocused) return
    
    const shouldPoll = selectedTab === 'processing' || cancellingIds.length > 0
    
    if (!shouldPoll) return

    // Poll every 5 seconds
    const interval = setInterval(() => {
      loadData()
    }, 5000)

    return () => clearInterval(interval)
  }, [isFocused, selectedTab, cancellingIds.length, loadData])

  const openReceipt = (appointment) => {
    setActiveAppointment(appointment)
    setVisibleReceipt(true)
  }

  const handleCancel = (appointment) => {
    setCancelModal({ visible: true, appointment })
    setCancelReason('')
    setBankName('')
    setBankAccountName('')
    setBankAccountNumber('')
  }

  const submitCancel = async () => {
    const appt = cancelModal.appointment
    if (!appt) return
    if (!cancelReason.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập lý do hủy.')
      return
    }
    if (!bankName.trim() || !bankAccountName.trim() || !bankAccountNumber.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập đầy đủ thông tin ngân hàng.')
      return
    }
    
    // Extract actual ID - for package bookings, id is "package_${row.id}"
    let actualId = appt.id
    if (typeof appt.id === 'string' && appt.id.startsWith('package_')) {
      actualId = appt.id.replace('package_', '')
    }
    
    // Set status to "cancelling" immediately - update state before closing modal
    setCancellingIds(prev => {
      if (prev.includes(appt.id)) return prev
      return [...prev, appt.id]
    })
    
    // Store the appointment in pendingCancellingAppointments so it shows immediately
    setPendingCancellingAppointments(prev => {
      // Check if already exists
      if (prev.some(item => item.id === appt.id)) return prev
      return [...prev, appt]
    })
    
    // Close modal and clear form
    setCancelModal({ visible: false, appointment: null })
    const reason = cancelReason
    const bank = bankName
    const accountName = bankAccountName
    const accountNumber = bankAccountNumber
    setCancelReason('')
    setBankName('')
    setBankAccountName('')
    setBankAccountNumber('')
    
    // Switch to processing tab
    setSelectedTab('processing')
    
    try {
      await patientService.cancelAppointment(actualId, {
        reason: reason,
        refund_bank_name: bank,
        refund_account_name: accountName,
        refund_account_number: accountNumber
      })
      Alert.alert('Thành công', 'Đã gửi yêu cầu hủy, chờ nhân viên xử lý.')
      // Reload data - appointment will stay in cancellingIds and show in processing tab
      // The cleanup logic in loadData will preserve it if it still exists in the system
      await loadData()
    } catch (error) {
      console.error('Cancel appointment error:', error?.response?.data || error)
      const message = error?.response?.data?.message || 'Không thể hủy lịch. Vui lòng thử lại.'
      // Remove from cancelling array and pending appointments on error
      setCancellingIds(prev => prev.filter(id => id !== appt.id))
      setPendingCancellingAppointments(prev => prev.filter(item => item.id !== appt.id))
      Alert.alert('Lỗi', message)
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
            onPress={() => {
              if (navigation?.canGoBack()) {
                navigation.goBack()
              } else {
                navigation?.navigate('Main', { screen: 'Home' })
              }
            }}
          >
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <View style={styles.logoContainer}>
              <Text style={styles.logoText}>M+</Text>
        </View>
          </View>
          <View style={styles.backButton} />
        </View>
        <Text style={styles.headerTitle}>Danh sách phiếu khám bệnh</Text>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'upcoming' && styles.tabActive]}
          onPress={() => setSelectedTab('upcoming')}
        >
          <Text style={[styles.tabText, selectedTab === 'upcoming' && styles.tabTextActive]}>
            Sắp tới
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, selectedTab === 'processing' && styles.tabActive]}
          onPress={() => setSelectedTab('processing')}
        >
          <Text style={[styles.tabText, selectedTab === 'processing' && styles.tabTextActive]}>
            Xử lý
          </Text>
          {cancellingIds.length > 0 && (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{cancellingIds.length}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, selectedTab === 'completed' && styles.tabActive]}
          onPress={() => setSelectedTab('completed')}
        >
          <Text style={[styles.tabText, selectedTab === 'completed' && styles.tabTextActive]}>
            Hoàn thành
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, selectedTab === 'cancelled' && styles.tabActive]}
          onPress={() => setSelectedTab('cancelled')}
        >
          <Text style={[styles.tabText, selectedTab === 'cancelled' && styles.tabTextActive]}>
            Đã hủy
          </Text>
        </TouchableOpacity>
      </View>

      {/* Appointments List */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {(!appointmentsWithProcessing[selectedTab] || appointmentsWithProcessing[selectedTab].length === 0) ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={80} color="#CBD5E1" />
            <Text style={styles.emptyText}>
              {selectedTab === 'processing' ? 'Chưa có đơn nào đang xử lý' : 'Chưa có phiếu khám nào'}
            </Text>
          </View>
        ) : (
          appointmentsWithProcessing[selectedTab].map((appointment) => (
            <View key={appointment.id} style={styles.appointmentCard}>
              {/* Header: Mã phiếu + Tên bệnh nhân + Xem chi tiết */}
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <Text style={styles.ticketCodeLabel}>Mã phiếu:</Text>
                  <Text style={styles.ticketCode}>{appointment.ticketCode}</Text>
                  <Text style={styles.patientName}>{appointment.patientName}</Text>
                </View>
                <TouchableOpacity onPress={() => openReceipt(appointment)}>
                  <Text style={styles.detailLink}>Xem chi tiết {'>'}</Text>
                </TouchableOpacity>
                </View>

              {/* Dotted divider */}
              <View style={styles.dottedDivider} />

              {/* Content */}
              <View style={styles.cardContent}>
                <Text style={styles.hospitalName}>BỆNH VIỆN MẮT</Text>
                
                {/* Bác sĩ */}
                {appointment.type === 'appointment' && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Bác sĩ:</Text>
                    <Text style={styles.infoValue}>{appointment.doctor || '—'}</Text>
              </View>
                )}

                {/* Người đặt */}
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Người đặt:</Text>
                  <Text style={styles.infoValue}>{appointment.patientName || '—'}</Text>
                </View>

                {/* Khung giờ */}
                {appointment.timeRange && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Khung giờ:</Text>
                    <Text style={styles.infoValue}>{appointment.timeRange}</Text>
                </View>
                )}

                {/* Phòng khám */}
                {appointment.type === 'appointment' && appointment.roomName && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Phòng khám:</Text>
                    <Text style={styles.infoValue}>{appointment.roomName}</Text>
                  </View>
                )}

                {/* Hình thức thanh toán */}
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Hình thức thanh toán:</Text>
                  <Text style={styles.infoValue}>
                    {appointment.method === 'BHYT' ? 'BHYT' : (appointment.method || 'Thanh toán thường')}
                  </Text>
                </View>

                {/* Chuyên khoa */}
                {appointment.type === 'appointment' && appointment.specialty && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Chuyên khoa:</Text>
                    <Text style={styles.infoValue}>{appointment.specialty}</Text>
                  </View>
                )}

                {/* Số thứ tự */}
                {appointment.type === 'appointment' && appointment.orderNo && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Số thứ tự:</Text>
                    <Text style={styles.infoValue}>{appointment.orderNo}</Text>
                  </View>
                )}

                {/* Giờ khám dự kiến */}
                {appointment.type === 'appointment' && appointment.examTime && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Giờ khám dự kiến:</Text>
                    <Text style={styles.infoValue}>
                      {appointment.examTime} {appointment.timePeriod ? `(${appointment.timePeriod})` : ''}
                    </Text>
                  </View>
                )}

                {/* Trạng thái */}
                <View style={styles.statusRow}>
                  <Text style={styles.statusLabel}>Trạng thái:</Text>
                  <View style={styles.statusBadgeContainer}>
                    <Text style={[styles.statusValue, {
                      color: (selectedTab === 'processing' || cancellingIds.includes(appointment.id)) ? '#F59E0B' :
                             appointment.status === 'confirmed' ? '#10B981' :
                             appointment.status === 'completed' ? '#3B82F6' :
                             appointment.status === 'cancelled' ? '#EF4444' :
                             appointment.status === 'no_show' ? '#6B7280' : '#64748B'
                    }]}>
                      {(selectedTab === 'processing' || cancellingIds.includes(appointment.id)) ? 'Đang xử lý' :
                       appointment.status === 'confirmed' ? 'Đã xác nhận' :
                       appointment.status === 'completed' ? 'Hoàn thành' :
                       appointment.status === 'cancelled' ? 'Đã hủy' :
                       appointment.status === 'no_show' ? 'Không đến' :
                       appointment.status === 'checked_in' ? 'Đã đến' :
                       'Chờ xác nhận'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Nút hủy - chỉ hiển thị trong tab "Sắp tới" và status "confirmed" và không đang xử lý */}
              {selectedTab === 'upcoming' && appointment.status === 'confirmed' && !cancellingIds.includes(appointment.id) && (
                <View style={styles.cancelButtonContainer}>
                  <TouchableOpacity 
                    style={styles.cancelButton}
                    onPress={() => handleCancel(appointment)}
                  >
                    <Ionicons name="close-circle-outline" size={20} color="#EF4444" />
                    <Text style={styles.cancelButtonText}>Hủy lịch</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))
        )}
        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Cancel modal */}
      <Modal visible={cancelModal.visible} transparent animationType="fade" onRequestClose={() => setCancelModal({ visible: false, appointment: null })}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Hủy lịch khám</Text>

            <Text style={styles.inputLabel}>Lý do hủy</Text>
            <TextInput
              style={styles.input}
              placeholder="Nhập lý do hủy"
              value={cancelReason}
              onChangeText={setCancelReason}
              multiline
            />

            <Text style={styles.inputLabel}>Ngân hàng</Text>
            <TextInput
              style={styles.input}
              placeholder="Tên ngân hàng"
              value={bankName}
              onChangeText={setBankName}
            />

            <Text style={styles.inputLabel}>Tên chủ tài khoản (trùng tên bệnh nhân)</Text>
            <TextInput
              style={styles.input}
              placeholder="Tên chủ tài khoản"
              value={bankAccountName}
              onChangeText={setBankAccountName}
            />

            <Text style={styles.inputLabel}>Số tài khoản</Text>
            <TextInput
              style={styles.input}
              placeholder="Số tài khoản"
              value={bankAccountNumber}
              onChangeText={setBankAccountNumber}
              keyboardType="number-pad"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalBtn, styles.modalBtnSecondary]} onPress={() => setCancelModal({ visible: false, appointment: null })}>
                <Text style={[styles.modalBtnText, { color: '#0EA5E9' }]}>Đóng</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, styles.modalBtnPrimary]} onPress={submitCancel}>
                <Text style={styles.modalBtnText}>Gửi yêu cầu</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Receipt Modal - Phiếu khám bệnh */}
      <Modal visible={visibleReceipt} transparent animationType="slide" onRequestClose={() => setVisibleReceipt(false)}>
        <View style={styles.receiptModalOverlay}>
          <View style={styles.receiptContainer}>
            {/* Header */}
            <LinearGradient colors={['#0EA5E9', '#0284C7']} style={styles.receiptHeader}>
              <TouchableOpacity onPress={() => setVisibleReceipt(false)} style={styles.receiptBackButton}>
                <Ionicons name="arrow-back" size={24} color="white" />
              </TouchableOpacity>
              <Text style={styles.receiptHeaderTitle}>Phiếu khám bệnh</Text>
              <TouchableOpacity style={styles.receiptHelpButton}>
                <Text style={styles.receiptHelpText}>Thắc mắc</Text>
              </TouchableOpacity>
            </LinearGradient>

            {/* Sub Header */}
            <View style={styles.receiptSubHeader}>
              <Text style={styles.receiptSubHeaderText}>Phiếu khám bệnh trực tuyến </Text>
              <Text style={styles.receiptSubHeaderBrand}>medpro</Text>
            </View>

            {/* Main Content Card */}
            <ScrollView style={styles.receiptScrollView} contentContainerStyle={styles.receiptScrollContent}>
              <View style={styles.receiptCard}>
                {/* Hospital Info */}
                <View style={styles.receiptHospitalSection}>
                  <Text style={styles.receiptHospitalName}>Bệnh Viện Mắt</Text>
                  <Text style={styles.receiptHospitalAddress}>
                    Địa chỉ: 280 Điện Biên Phủ, phường Xuân Hòa, TP. Hồ Chí Minh{'\n'}
                    (Địa chỉ cũ: 280 Điện Biên Phủ, Phường Võ Thị Sáu, Quận 3, TP. Hồ Chí Minh)
              </Text>
                </View>


                {/* Payment Status */}
                <View style={styles.receiptPaymentStatus}>
                  {activeAppointment?.status === 'cancelled' ? (
                    <View style={styles.receiptPaymentBadgeCancelled}>
                      <Ionicons name="close-circle" size={20} color="white" />
                      <Text style={styles.receiptPaymentText}>Đã hủy</Text>
                    </View>
                  ) : (
                    <View style={styles.receiptPaymentBadge}>
                      <Ionicons name="checkmark-circle" size={20} color="white" />
                      <Text style={styles.receiptPaymentText}>Đã thanh toán</Text>
                    </View>
                  )}
                </View>

                {/* Queue Number */}
                {activeAppointment?.orderNo && (
                  <View style={styles.receiptQueueSection}>
                    <Text style={styles.receiptQueueLabel}>Số thứ tự tiếp nhận</Text>
                    <Text style={styles.receiptQueueNumber}>{activeAppointment.orderNo}</Text>
                    <TouchableOpacity style={styles.receiptDownloadButton}>
                      <Ionicons name="download-outline" size={16} color="#0EA5E9" />
                      <Text style={styles.receiptDownloadText}>Tải xuống</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Appointment Details */}
                <View style={styles.receiptDetailsSection}>
                  <View style={styles.receiptDetailRow}>
                    <Text style={styles.receiptDetailLabel}>Mã phiếu:</Text>
                    <Text style={styles.receiptDetailValue}>
                      {activeAppointment?.ticketCode || generateTicketCode(activeAppointment?.raw?.id || activeAppointment?.id || '')}
              </Text>
            </View>

                  <View style={styles.receiptDetailRow}>
                    <Text style={styles.receiptDetailLabel}>Hình thức khám:</Text>
                    <Text style={styles.receiptDetailValue}>
                      {activeAppointment?.method === 'BHYT' ? 'Khám BHYT' : 'Khám thu phí'}
              </Text>
            </View>

                  {activeAppointment?.type === 'appointment' && activeAppointment?.roomName && (
                    <View style={styles.receiptDetailRow}>
                      <Text style={styles.receiptDetailLabel}>Khu khám:</Text>
                      <Text style={styles.receiptDetailValue}>Khu khám B</Text>
              </View>
            )}

                  {activeAppointment?.type === 'appointment' && activeAppointment?.specialty && (
                    <View style={styles.receiptDetailRow}>
                      <Text style={styles.receiptDetailLabel}>Chuyên khoa:</Text>
                      <Text style={styles.receiptDetailValue}>{activeAppointment.specialty}</Text>
              </View>
                  )}

                  {activeAppointment?.type === 'appointment' && activeAppointment?.roomName && (
                    <View style={styles.receiptDetailRow}>
                      <Text style={styles.receiptDetailLabel}>Phòng khám:</Text>
                      <Text style={styles.receiptDetailValue}>{activeAppointment.roomName}</Text>
            </View>
                  )}
          </View>
        </View>
            </ScrollView>

            {/* Footer Buttons */}
            <View style={styles.receiptFooter}>
              <TouchableOpacity 
                style={styles.receiptFooterButton}
                onPress={() => Linking.openURL('tel:19002115')}
              >
                <Text style={styles.receiptFooterButtonText}>Hotline: 1900 2115</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.receiptFooterButton, styles.receiptFooterButtonPrimary]}
                onPress={() => {
                  setVisibleReceipt(false)
                  navigation.navigate('Home')
                }}
              >
                <Text style={styles.receiptFooterButtonTextPrimary}>Màn hình chính</Text>
      </TouchableOpacity>
            </View>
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
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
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
  logoContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0EA5E9',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
    textAlign: 'center',
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    position: 'relative',
  },
  tabActive: {
    borderBottomColor: '#0EA5E9',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
  },
  tabTextActive: {
    color: '#0EA5E9',
  },
  tabBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: 'white',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  appointmentCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardHeaderLeft: {
    flex: 1,
  },
  ticketCodeLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  ticketCode: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 8,
  },
  patientName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  detailLink: {
    fontSize: 14,
    color: '#0EA5E9',
    fontWeight: '600',
  },
  dottedDivider: {
    height: 1,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    borderStyle: 'dashed',
    marginVertical: 12,
  },
  cardContent: {
    marginTop: 8,
  },
  hospitalName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: '#64748B',
    width: 120,
  },
  infoValue: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '500',
    flex: 1,
  },
  statusRow: {
    flexDirection: 'row',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  statusLabel: {
    fontSize: 14,
    color: '#64748B',
    width: 120,
  },
  statusBadgeContainer: {
    flex: 1,
  },
  statusValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  emptyText: {
    fontSize: 16,
    color: '#94A3B8',
    marginTop: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    width: '85%',
    maxWidth: 420
  },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, color: '#0F172A' },
  modalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  modalLabel: { color: '#64748B', fontSize: 14 },
  modalValue: { color: '#0F172A', fontWeight: '600', fontSize: 14 },
  modalActions: { marginTop: 16, flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  modalBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10 },
  modalBtnPrimary: { backgroundColor: '#0EA5E9' },
  modalBtnSecondary: { backgroundColor: '#E0F2FE' },
  modalBtnText: { color: 'white', fontWeight: '700' },
  // Receipt Modal Styles
  receiptModalOverlay: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  receiptContainer: {
    flex: 1,
  },
  receiptHeader: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  receiptBackButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptHeaderTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: 'white',
    flex: 1,
    textAlign: 'center',
  },
  receiptHelpButton: {
    width: 80,
    alignItems: 'flex-end',
  },
  receiptHelpText: {
    fontSize: 14,
    color: 'white',
    fontWeight: '600',
  },
  receiptSubHeader: {
    backgroundColor: 'white',
    paddingVertical: 12,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  receiptSubHeaderText: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '500',
  },
  receiptSubHeaderBrand: {
    fontSize: 14,
    color: '#0EA5E9',
    fontWeight: '700',
  },
  receiptScrollView: {
    flex: 1,
  },
  receiptScrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  receiptCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  receiptHospitalSection: {
    marginBottom: 24,
  },
  receiptHospitalName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
  },
  receiptHospitalAddress: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 20,
  },
  receiptPaymentStatus: {
    marginBottom: 24,
    alignItems: 'center',
  },
  receiptPaymentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 8,
  },
  receiptPaymentBadgeCancelled: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF4444',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 8,
  },
  receiptPaymentText: {
    fontSize: 14,
    fontWeight: '700',
    color: 'white',
  },
  receiptQueueSection: {
    marginBottom: 24,
    alignItems: 'center',
  },
  receiptQueueLabel: {
    fontSize: 14,
    color: '#0EA5E9',
    fontWeight: '600',
    marginBottom: 12,
  },
  receiptQueueNumber: {
    fontSize: 64,
    fontWeight: '800',
    color: '#0EA5E9',
    marginBottom: 12,
  },
  receiptDownloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  receiptDownloadText: {
    fontSize: 14,
    color: '#0EA5E9',
    fontWeight: '600',
  },
  receiptDetailsSection: {
    gap: 12,
  },
  receiptDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  receiptDetailLabel: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '500',
    flex: 1,
  },
  receiptDetailValue: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  receiptFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 12,
  },
  receiptFooterButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#0EA5E9',
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptFooterButtonPrimary: {
    backgroundColor: '#0EA5E9',
    borderColor: '#0EA5E9',
  },
  receiptFooterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0EA5E9',
  },
  receiptFooterButtonTextPrimary: {
    color: 'white',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 6,
    marginTop: 10
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFF',
    marginBottom: 4
  },
  cancelButtonContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
    gap: 8,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
  },
})

export default AppointmentsScreen
