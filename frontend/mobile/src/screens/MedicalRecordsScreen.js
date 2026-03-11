// Màn hình Hồ Sơ Bệnh Án - Hiển thị lịch sử khám bệnh, chẩn đoán và đơn thuốc
import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { printToFileAsync } from 'expo-print'
import { shareAsync } from 'expo-sharing'
import { patientService } from '../services/api'

const MedicalRecordsScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(true)
  const [history, setHistory] = useState([])
  const [summary, setSummary] = useState(null)
  const [expandedItems, setExpandedItems] = useState(new Set())
  const [patientProfile, setPatientProfile] = useState(null)

  useEffect(() => {
    loadHistory()
  }, [])

  const loadHistory = async () => {
    try {
      setLoading(true)
      const data = await patientService.getPrescriptionHistory()
      setHistory(data.treatment_history || [])
      setSummary(data.summary || {})
    } catch (error) {
      console.error('Load history error:', error)
      Alert.alert('Lỗi', 'Không thể tải lịch sử khám bệnh')
    } finally {
      setLoading(false)
    }
  }

  // Fetch profile separately to ensure we have patient details for the PDF
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const profile = await patientService.getProfile()
        setPatientProfile(profile)
      } catch (error) {
        console.error('Error fetching profile for PDF:', error)
      }
    }
    fetchProfile()
  }, [])

  const handleDownloadRecord = async (visit) => {
    try {
      const p = patientProfile || {}
      // Format DOB to get Year
      const birthYear = p.dob ? new Date(p.dob).getFullYear() : '....'
      const gender = p.gender === 'male' ? 'Nam' : (p.gender === 'female' ? 'Nữ' : 'Khác')
      const address = p.address || '..................................................'

      const today = new Date()
      const day = today.getDate()
      const month = today.getMonth() + 1
      const year = today.getFullYear()

      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
            <style>
              body { font-family: 'Times New Roman', serif; padding: 30px; color: #000; font-size: 14pt; line-height: 1.4; }
              .header { display: flex; justify-content: space-between; margin-bottom: 20px; border-bottom: 2px solid #ccc; padding-bottom: 10px; }
              .header-left { width: 60%; }
              .header-right { width: 40%; text-align: right; font-size: 11pt; }
              .facility-name { font-weight: bold; text-transform: uppercase; font-size: 13pt; }
              .title { text-align: center; font-weight: bold; font-size: 22pt; margin: 20px 0; text-transform: uppercase; }
              .info-row { margin-bottom: 8px; }
              .info-row span { margin-right: 15px; }
              .bold { font-weight: bold; }
              .diagnosis { font-weight: bold; margin-top: 15px; margin-bottom: 15px; font-size: 15pt; }
              
              .med-list { list-style-type: none; padding: 0; margin-top: 10px; }
              .med-item { margin-bottom: 15px; page-break-inside: avoid; }
              .med-header { display: flex; justify-content: space-between; align-items: baseline; }
              .med-name { font-weight: bold; font-size: 15pt; }
              .med-qty { font-weight: bold; font-size: 15pt; }
              .med-usage { font-style: italic; margin-left: 20px; font-size: 13pt; }
              
              .footer { margin-top: 40px; display: flex; justify-content: flex-end; }
              .signature-block { text-align: center; width: 250px; }
              .date-line { font-style: italic; margin-bottom: 10px; }
              .doc-title { font-weight: bold; text-transform: uppercase; }
              .signature-space { height: 80px; }
            </style>
          </head>
          <body>
            
            <div class="header">
              <div class="header-left">
                <div class="facility-name">PHÒNG KHÁM MEDBOOKING</div>
                <div>Địa chỉ: TP.HCM</div>
                <div>SĐT: 0909123456</div>
              </div>
              <div class="header-right">
                <div>Mã hồ sơ: ${visit.encounter_id}</div>
              </div>
            </div>

            <div class="title">ĐƠN THUỐC</div>

            <div class="patient-info">
              <div class="info-row">
                <span class="bold">Họ tên: <span style="text-transform: uppercase;">${p.name || '................................'}</span></span>
                <span>Tuổi: ${birthYear ? (year - birthYear) : '...'}</span>
                <span>Giới tính: ${gender}</span>
              </div>
              <div class="info-row">
                <span>Địa chỉ: ${address}</span>
              </div>
              
              <div class="diagnosis">
                Chẩn đoán: ${visit.diagnoses?.map(d => d.description).join(', ') || visit.summary || '....................'}
              </div>
            </div>

            <div class="med-list">
              ${visit.prescriptions?.flatMap(p => p.items).map((item, index) => `
                <div class="med-item">
                  <div class="med-header">
                    <span class="med-name">${index + 1}. ${item.medication?.name || 'Thuốc'}${item.medication?.strength ? ' ' + item.medication.strength : ''}</span>
                    <span class="med-qty">${item.quantity} ${item.medication?.unit || 'Viên'}</span>
                  </div>
                  <div class="med-usage">
                    Cách dùng: ${item.dosage ? item.dosage : ''} ${item.frequency ? '- ' + item.frequency : ''} ${item.duration_days ? '(Uống ' + item.duration_days + ' ngày)' : ''}
                  </div>
                </div>
              `).join('') || '<div style="text-align:center; font-style:italic;">(Không có đơn thuốc)</div>'}
            </div>

            ${visit.prescriptions?.some(p => p.note) ? `
              <div style="margin-top:20px; font-style:italic;">
                <strong>Lời dặn:</strong> ${visit.prescriptions.map(p => p.note).join('; ')}
              </div>
            ` : ''}

            <div class="footer">
              <div class="signature-block">
                <div class="date-line">Ngày ${day} tháng ${month} năm ${year}</div>
                <div class="doc-title">Bác sĩ điều trị</div>
                <div class="signature-space"></div>
                <div class="bold">${visit.doctor?.name || '....................'}</div>
              </div>
            </div>

          </body>
        </html>
      `

      const { uri } = await printToFileAsync({
        html: htmlContent,
        base64: false
      })

      await shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' })
    } catch (error) {
      console.error('Download error:', error)
      Alert.alert('Lỗi', 'Không thể tạo file PDF')
    }
  }

  const toggleExpand = (encounterId) => {
    const newExpanded = new Set(expandedItems)
    if (newExpanded.has(encounterId)) {
      newExpanded.delete(encounterId)
    } else {
      newExpanded.add(encounterId)
    }
    setExpandedItems(newExpanded)
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString)
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0EA5E9" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#8B5CF6', '#7C3AED']}
        style={styles.header}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Hồ Sơ Bệnh Án</Text>
        <View style={styles.placeholder} />
      </LinearGradient>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
        nestedScrollEnabled={true}
        bounces={true}
        scrollEnabled={true}
        alwaysBounceVertical={false}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={false}
        persistentScrollbar={true}
      >
        {/* Summary Card */}
        {summary && (
          <View style={styles.summaryCard}>
            <View style={styles.summaryItem}>
              <Ionicons name="calendar" size={24} color="#0EA5E9" />
              <View style={styles.summaryText}>
                <Text style={styles.summaryLabel}>Tổng số lần khám</Text>
                <Text style={styles.summaryValue}>{summary.total_visits || 0}</Text>
              </View>
            </View>
            <View style={styles.summaryItem}>
              <Ionicons name="medical" size={24} color="#10B981" />
              <View style={styles.summaryText}>
                <Text style={styles.summaryLabel}>Tổng số đơn thuốc</Text>
                <Text style={styles.summaryValue}>{summary.total_prescriptions || 0}</Text>
              </View>
            </View>
          </View>
        )}

        {/* History List */}
        {history.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={64} color="#CBD5E1" />
            <Text style={styles.emptyText}>Chưa có lịch sử khám bệnh</Text>
          </View>
        ) : (
          history.map((visit) => {
            const isExpanded = expandedItems.has(visit.encounter_id)
            const hasDiagnoses = visit.diagnoses && visit.diagnoses.length > 0
            const hasPrescriptions = visit.prescriptions && visit.prescriptions.length > 0

            return (
              <View key={visit.encounter_id} style={styles.visitCard}>
                {/* Visit Header */}
                <TouchableOpacity
                  style={styles.visitHeader}
                  onPress={() => toggleExpand(visit.encounter_id)}
                >
                  <View style={styles.visitHeaderContent}>
                    <View style={styles.visitDateContainer}>
                      <Ionicons name="calendar-outline" size={20} color="#0EA5E9" />
                      <Text style={styles.visitDate}>
                        {formatDate(visit.visit_date)}
                      </Text>
                    </View>
                    {visit.doctor && (
                      <View style={styles.doctorInfo}>
                        <Ionicons name="person-outline" size={16} color="#64748B" />
                        <Text style={styles.doctorName}>{visit.doctor.name}</Text>
                      </View>
                    )}
                  </View>
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={24}
                    color="#64748B"
                  />
                </TouchableOpacity>

                {/* Expanded Content */}
                {isExpanded && (
                  <View style={styles.expandedContent}>
                    {/* Download Button */}
                    <TouchableOpacity
                      style={styles.downloadButton}
                      onPress={() => handleDownloadRecord(visit)}
                    >
                      <Ionicons name="download-outline" size={20} color="white" />
                      <Text style={styles.downloadButtonText}>Tải hồ sơ PDF</Text>
                    </TouchableOpacity>

                    {/* Summary */}
                    {visit.summary && (
                      <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Tóm tắt</Text>
                        <Text style={styles.sectionText}>{visit.summary}</Text>
                      </View>
                    )}

                    {/* Diagnoses */}
                    {hasDiagnoses && (
                      <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                          <Ionicons name="medical-outline" size={20} color="#EF4444" />
                          <Text style={styles.sectionTitle}>Chẩn đoán</Text>
                        </View>
                        {visit.diagnoses.map((dx, idx) => (
                          <View key={idx} style={styles.diagnosisItem}>
                            <View style={styles.diagnosisCode}>
                              <Text style={styles.diagnosisCodeText}>{dx.code || 'N/A'}</Text>
                            </View>
                            <Text style={styles.diagnosisDescription}>
                              {dx.description || 'Không có mô tả'}
                            </Text>
                            {dx.is_primary && (
                              <View style={styles.primaryBadge}>
                                <Text style={styles.primaryBadgeText}>Chính</Text>
                              </View>
                            )}
                          </View>
                        ))}
                      </View>
                    )}

                    {/* Prescriptions */}
                    {hasPrescriptions && (
                      <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                          <Ionicons name="receipt-outline" size={20} color="#10B981" />
                          <Text style={styles.sectionTitle}>Đơn thuốc</Text>
                        </View>
                        {visit.prescriptions.map((prescription) => (
                          <View key={prescription.id} style={styles.prescriptionCard}>
                            {prescription.note && (
                              <Text style={styles.prescriptionNote}>
                                {prescription.note}
                              </Text>
                            )}
                            {prescription.items && prescription.items.length > 0 && (
                              <View>
                                {prescription.items.map((item, itemIdx) => (
                                  <View key={item.id} style={[styles.medicationItem, itemIdx > 0 && { marginTop: 12 }]}>
                                    <View style={styles.medicationHeader}>
                                      <Text style={styles.medicationName}>
                                        {item.medication?.name || 'Thuốc'}
                                      </Text>
                                      <Text style={styles.medicationQuantity}>
                                        SL: {item.quantity || 0} {item.medication?.unit ? item.medication.unit : ''}
                                      </Text>
                                    </View>
                                    <View style={styles.medicationDetails}>
                                      {item.dosage && (
                                        <Text style={[styles.medicationDetail, { marginRight: 8, marginBottom: 4 }]}>
                                          Liều: {item.dosage}
                                        </Text>
                                      )}
                                      {item.frequency && (
                                        <Text style={[styles.medicationDetail, { marginRight: 8, marginBottom: 4 }]}>
                                          Tần suất: {item.frequency}
                                        </Text>
                                      )}
                                      {item.duration_days > 0 && (
                                        <Text style={[styles.medicationDetail, { marginRight: 8, marginBottom: 4 }]}>
                                          Thời gian: {item.duration_days} ngày
                                        </Text>
                                      )}
                                    </View>
                                  </View>
                                ))}
                              </View>
                            )}
                          </View>
                        ))}
                      </View>
                    )}

                    {/* Completed Date */}
                    {visit.completed_date && (
                      <View style={styles.completedInfo}>
                        <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                        <Text style={styles.completedText}>
                          Hoàn thành: {formatDate(visit.completed_date)}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
            )
          })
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748B',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10, // Đảm bảo header ở trên
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'white',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 100, // Tăng padding bottom để có thể scroll xem hết
  },
  summaryCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-around',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryText: {
    marginTop: 8,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1E293B',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#94A3B8',
    marginTop: 16,
  },
  visitCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  visitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  visitHeaderContent: {
    flex: 1,
  },
  visitDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  visitDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginLeft: 8,
  },
  doctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doctorName: {
    fontSize: 14,
    color: '#64748B',
    marginLeft: 4,
  },
  expandedContent: {
    padding: 16,
    paddingTop: 0,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginLeft: 8,
  },
  sectionText: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  diagnosisItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    padding: 12,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
  },
  diagnosisCode: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 12,
  },
  diagnosisCodeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  diagnosisDescription: {
    flex: 1,
    fontSize: 14,
    color: '#1E293B',
  },
  primaryBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 8,
  },
  primaryBadgeText: {
    color: '#DC2626',
    fontSize: 10,
    fontWeight: '600',
  },
  prescriptionCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  prescriptionNote: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  medicationList: {
    // gap không được support trong React Native, dùng marginBottom thay thế
  },
  medicationItem: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
  },
  medicationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  medicationName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
    flex: 1,
  },
  medicationQuantity: {
    fontSize: 13,
    color: '#0EA5E9',
    fontWeight: '600',
  },
  medicationDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    // gap không được support, dùng marginRight và marginBottom thay thế
  },
  medicationDetail: {
    fontSize: 12,
    color: '#64748B',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  completedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  completedText: {
    fontSize: 12,
    color: '#10B981',
    marginLeft: 8,
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    padding: 10,
    borderRadius: 8,
    marginBottom: 16,
  },
  downloadButtonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 8,
  },

})

export default MedicalRecordsScreen

