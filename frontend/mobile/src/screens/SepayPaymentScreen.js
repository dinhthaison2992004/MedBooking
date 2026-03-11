// Màn hình thanh toán Sepay QR code
import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import api from '../services/api'

const SepayPaymentScreen = ({ route, navigation }) => {
  const {
    bookingId,
    packageId,
    appointmentId,
    slotId,
    qrCode,
    amount,
    invoiceCode,
    accountNumber,
    accountName,
  } = route.params || {}

  const [checking, setChecking] = useState(false)
  const [paid, setPaid] = useState(false)

  // Polling để kiểm tra thanh toán
  useEffect(() => {
    if ((!bookingId && !appointmentId) || paid) return

    const checkPayment = async () => {
      try {
        setChecking(true)
        // Kiểm tra booking status - có thể là package booking hoặc appointment
        if (bookingId) {
          // Package booking
          const res = await api.get(`/booking/package/booking/${bookingId}`)
          const bookingStatus = res.data?.booking?.status
          if (bookingStatus === 'confirmed') {
            setPaid(true)
            // Hiển thị thông báo ngắn và tự động chuyển màn hình
            Alert.alert('Thanh toán thành công', 'Đặt lịch của bạn đã được xác nhận!')
            navigation.navigate('Main', { 
              screen: 'Appointments',
              params: { refreshTs: Date.now() } // ép màn Lịch Khám load lại danh sách
            })
          }
        } else if (appointmentId) {
          // Appointment
          const res = await api.get(`/booking/${appointmentId}`)
          const appointmentStatus = res.data?.status
          if (appointmentStatus === 'confirmed') {
            setPaid(true)
            Alert.alert('Thanh toán thành công', 'Đặt lịch của bạn đã được xác nhận!')
            navigation.navigate('Main', { 
              screen: 'Appointments',
              params: { refreshTs: Date.now() }
            })
          }
        }
      } catch (e) {
        console.error('Error checking payment:', e)
      } finally {
        setChecking(false)
      }
    }

    // Kiểm tra ngay lập tức
    checkPayment()

    // Polling mỗi 5 giây
    const interval = setInterval(checkPayment, 5000)

    return () => clearInterval(interval)
  }, [bookingId, appointmentId, paid])

  const handleCopyAccount = () => {
    // Copy account number to clipboard (cần thêm clipboard library)
    Alert.alert('Thông báo', `Số tài khoản: ${accountNumber}`)
  }

  const handleDone = () => {
    navigation.navigate('Main', { screen: 'Appointments' })
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <LinearGradient colors={['#0EA5E9', '#0284C7']} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Thanh Toán</Text>
          <View style={{ width: 24 }} />
        </View>
      </LinearGradient>

      {paid ? (
        // Success state
        <View style={styles.successContainer}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={80} color="#10B981" />
          </View>
          <Text style={styles.successTitle}>Thanh toán thành công!</Text>
          <Text style={styles.successText}>
            Đặt lịch của bạn đã được xác nhận
          </Text>
          <TouchableOpacity style={styles.doneBtn} onPress={handleDone}>
            <Text style={styles.doneBtnText}>Xem lịch đặt</Text>
          </TouchableOpacity>
        </View>
      ) : (
        // Payment QR code
        <>
          {/* Payment Info */}
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Mã hóa đơn:</Text>
              <Text style={styles.infoValue}>{invoiceCode || '—'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Số tiền:</Text>
              <Text style={styles.infoValue}>
                {amount ? amount.toLocaleString('vi-VN') + ' đ' : '—'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Tài khoản:</Text>
              <TouchableOpacity onPress={handleCopyAccount}>
                <Text style={[styles.infoValue, styles.accountValue]}>
                  {accountNumber || '—'}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Chủ tài khoản:</Text>
              <Text style={styles.infoValue}>{accountName || '—'}</Text>
            </View>
          </View>

          {/* QR Code */}
          <View style={styles.qrContainer}>
            <Text style={styles.qrTitle}>Quét mã QR để thanh toán</Text>
            {qrCode ? (
              <Image
                source={{ uri: qrCode }}
                style={styles.qrImage}
                resizeMode="contain"
              />
            ) : (
              <View style={styles.qrPlaceholder}>
                <Ionicons name="qr-code-outline" size={80} color="#94A3B8" />
                <Text style={styles.qrPlaceholderText}>
                  Không thể tải QR code
                </Text>
              </View>
            )}
          </View>

          {/* Instructions */}
          <View style={styles.instructionsCard}>
            <Text style={styles.instructionsTitle}>Hướng dẫn thanh toán:</Text>
            <View style={styles.instructionItem}>
              <Ionicons name="1" size={20} color="#0EA5E9" />
              <Text style={styles.instructionText}>
                Mở ứng dụng ngân hàng trên điện thoại
              </Text>
            </View>
            <View style={styles.instructionItem}>
              <Ionicons name="2" size={20} color="#0EA5E9" />
              <Text style={styles.instructionText}>
                Quét mã QR hoặc chuyển khoản đến số tài khoản trên
              </Text>
            </View>
            <View style={styles.instructionItem}>
              <Ionicons name="3" size={20} color="#0EA5E9" />
              <Text style={styles.instructionText}>
                Nhập nội dung chuyển khoản: {invoiceCode || 'Mã hóa đơn'}
              </Text>
            </View>
            <View style={styles.instructionItem}>
              <Ionicons name="4" size={20} color="#0EA5E9" />
              <Text style={styles.instructionText}>
                Hệ thống sẽ tự động xác nhận sau khi nhận được thanh toán
              </Text>
            </View>
          </View>

          {/* Checking Status */}
          {checking && (
            <View style={styles.checkingContainer}>
              <ActivityIndicator size="small" color="#0EA5E9" />
              <Text style={styles.checkingText}>
                Đang kiểm tra thanh toán...
              </Text>
            </View>
          )}
        </>
      )}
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
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  infoCard: {
    backgroundColor: 'white',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: '#64748B',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  accountValue: {
    color: '#0EA5E9',
  },
  qrContainer: {
    backgroundColor: 'white',
    margin: 16,
    marginTop: 0,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  qrTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 16,
  },
  qrImage: {
    width: 250,
    height: 250,
  },
  qrPlaceholder: {
    width: 250,
    height: 250,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
  },
  qrPlaceholderText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748B',
  },
  instructionsCard: {
    backgroundColor: 'white',
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 12,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  instructionText: {
    flex: 1,
    fontSize: 14,
    color: '#475569',
    marginLeft: 8,
  },
  checkingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 8,
  },
  checkingText: {
    fontSize: 14,
    color: '#64748B',
  },
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    minHeight: 400,
  },
  successIcon: {
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
  },
  successText: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 32,
  },
  doneBtn: {
    backgroundColor: '#0EA5E9',
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 8,
  },
  doneBtnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
})

export default SepayPaymentScreen

