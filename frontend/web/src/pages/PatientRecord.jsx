import React, { useEffect, useState } from 'react'
import { useParams, Link, useSearchParams } from 'react-router-dom'
import DoctorLayout from '../components/DoctorLayout'
import { doctorPatientService, doctorEncounterService, doctorPrescriptionService, labPackageService, followUpService } from '../services/api'
import { User, Phone, Calendar, MapPin, Users, FileText, Stethoscope, Pill, FlaskConical, CheckCircle, X, Edit, Save, Sparkles, Clock, Sun, Moon, Award, DollarSign, Calculator, Plus, Printer } from 'lucide-react'
import toast from 'react-hot-toast'
import { printPrescription } from '../utils/printPrescription'

const getStatusVietnamese = (status) => {
  const statusMap = {
    'pending': 'Đang chờ',
    'confirmed': 'Đã xác nhận',
    'completed': 'Hoàn thành',
    'cancelled': 'Đã hủy',
    'no_show': 'Không đến'
  }
  return statusMap[status] || status
}

const getStatusBadgeClass = (status) => {
  const classMap = {
    'pending': 'bg-gradient-to-r from-yellow-100 to-yellow-200 text-yellow-800 border-yellow-300',
    'confirmed': 'bg-gradient-to-r from-blue-100 to-blue-200 text-blue-800 border-blue-300',
    'completed': 'bg-gradient-to-r from-green-100 to-green-200 text-green-800 border-green-300',
    'cancelled': 'bg-gradient-to-r from-red-100 to-red-200 text-red-800 border-red-300',
    'no_show': 'bg-gradient-to-r from-gray-100 to-gray-200 text-gray-800 border-gray-300'
  }
  return classMap[status] || 'bg-gray-100 text-gray-800'
}

const PatientRecord = () => {
  const { patientId } = useParams()
  const [searchParams] = useSearchParams()
  const appointmentId = searchParams.get('appointment_id')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [autoCreatingEncounter, setAutoCreatingEncounter] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [note, setNote] = useState('')
  const [manageEncounterId, setManageEncounterId] = useState(null)
  const [diag, setDiag] = useState({ code: '', description: '' })
  const [lab, setLab] = useState({ test_name: '', notes: '' })
  const [medModal, setMedModal] = useState(false)
  const [meds, setMeds] = useState([])
  const [items, setItems] = useState([]) // { medication_id, name, quantity, dosage, frequency, duration_days, time_of_day: [] }
  const [saving, setSaving] = useState(false)
  const [initDiag, setInitDiag] = useState({ code: '', description: '' })
  const [initLab, setInitLab] = useState({ test_name: '', notes: '' })
  const [prescribeAfterCreate, setPrescribeAfterCreate] = useState(false)
  const [labPackages, setLabPackages] = useState([])
  const [labPkgSearch, setLabPkgSearch] = useState('')
  const [selectedPackageIds, setSelectedPackageIds] = useState(new Set())
  const [labPkgSearchForAdd, setLabPkgSearchForAdd] = useState('')
  const [selectedPackageIdsForAdd, setSelectedPackageIdsForAdd] = useState(new Set())
  const [showFollowUpModal, setShowFollowUpModal] = useState(false)
  const [followUpEncounterId, setFollowUpEncounterId] = useState(null)
  const [followUpDate, setFollowUpDate] = useState('')
  const [followUpTime, setFollowUpTime] = useState('')
  const [followUpReason, setFollowUpReason] = useState('')
  const [followUpNotes, setFollowUpNotes] = useState('')
  const [creatingFollowUp, setCreatingFollowUp] = useState(false)
  const [editingSummary, setEditingSummary] = useState({})

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const res = await doctorPatientService.getRecord(patientId)
        setData(res)

        if (appointmentId) {
          const hasEncounterForAppointment = res.encounters?.some(enc => enc.appointment_id === Number(appointmentId))
          if (!hasEncounterForAppointment && !autoCreatingEncounter) {
            setAutoCreatingEncounter(true)
            try {
              await doctorPatientService.createEncounter(patientId, {
                appointment_id: Number(appointmentId),
                note: 'Lần khám từ đặt lịch'
              })
              toast.success('Đã tạo lần khám')
              const res2 = await doctorPatientService.getRecord(patientId)
              setData(res2)
              const newEncounter = res2.encounters?.find(enc => enc.appointment_id === Number(appointmentId))
              if (newEncounter) {
                setManageEncounterId(newEncounter.id)
              }
            } catch (e) {
              if (e?.response?.status === 400 || e?.response?.status === 409) {
                const res2 = await doctorPatientService.getRecord(patientId)
                setData(res2)
                const existingEncounter = res2.encounters?.find(enc => enc.appointment_id === Number(appointmentId))
                if (existingEncounter) {
                  setManageEncounterId(existingEncounter.id)
                  toast.info('Lần khám đã tồn tại')
                }
              } else {
                toast.error(e?.response?.data?.message || 'Không thể tạo lần khám tự động')
              }
            } finally {
              setAutoCreatingEncounter(false)
            }
          } else if (hasEncounterForAppointment) {
            const existingEncounter = res.encounters?.find(enc => enc.appointment_id === Number(appointmentId))
            if (existingEncounter) {
              setManageEncounterId(existingEncounter.id)
            }
          }
        }
      } catch (e) {
        setError(e?.response?.data?.message || 'Không tải được hồ sơ bệnh án')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [patientId, appointmentId])

  // Tính tổng tiền cho một encounter
  const calculateEncounterTotal = (encounter) => {
    let total = 0

    // Tổng tiền thuốc
    if (encounter.Prescriptions) {
      encounter.Prescriptions.forEach(prescription => {
        if (prescription.PrescriptionItems) {
          prescription.PrescriptionItems.forEach(item => {
            const quantity = Number(item.quantity) || 0
            const unitPrice = Number(item.unit_price) || 0
            total += quantity * unitPrice
          })
        }
      })
    }

    // Tổng tiền xét nghiệm
    if (encounter.LabOrders) {
      encounter.LabOrders.forEach(labOrder => {
        if (labOrder.LabPackage && labOrder.status !== 'cancelled') {
          total += Number(labOrder.LabPackage.price) || 0
        }
      })
    }

    return total
  }

  if (loading) {
    return (
      <DoctorLayout>
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 text-lg">Đang tải hồ sơ...</p>
          </div>
        </div>
      </DoctorLayout>
    )
  }

  if (error) {
    return (
      <DoctorLayout>
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
          <div className="bg-red-50 border-2 border-red-200 text-red-700 px-6 py-4 rounded-xl font-medium">{error}</div>
        </div>
      </DoctorLayout>
    )
  }

  if (!data) return null

  const p = data.patient?.Profile || {}

  const openCreateModal = async () => {
    setNote('')
    try { const pkgs = await labPackageService.getActive(); setLabPackages(pkgs || []) } catch { setLabPackages([]) }
    setShowCreateModal(true)
  }

  const createEncounter = async () => {
    try {
      setCreating(true)
      const created = await doctorPatientService.createEncounter(patientId, { note })
      let encounterId = created?.id
      if (!encounterId) {
        const res = await doctorPatientService.getRecord(patientId)
        setData(res)
        encounterId = res.encounters?.[0]?.id
      }
      if (encounterId) {
        const ops = []
        if (initDiag.code) ops.push(doctorEncounterService.addDiagnosis(encounterId, initDiag))
        if (selectedPackageIds.size) {
          for (const id of Array.from(selectedPackageIds)) ops.push(doctorEncounterService.addLabOrder(encounterId, { package_id: id }))
        }
        if (ops.length) { try { await Promise.all(ops) } catch (_) { } }
      }
      setShowCreateModal(false)
      const res2 = await doctorPatientService.getRecord(patientId)
      setData(res2)
      const newest = res2.encounters?.[0]
      if (newest) {
        setManageEncounterId(newest.id)
        if (prescribeAfterCreate) {
          try { const list = await doctorPrescriptionService.listMedications(); setMeds(list || []) } catch { setMeds([]) }
          setMedModal(true)
        }
      }
      setInitDiag({ code: '', description: '' })
      setPrescribeAfterCreate(false)
      setSelectedPackageIds(new Set())
      toast.success('Đã tạo lần khám thành công')
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Không tạo được lần khám')
    } finally {
      setCreating(false)
    }
  }

  const openFollowUpModal = (encounterId) => {
    setFollowUpEncounterId(encounterId)
    const defaultDate = new Date()
    defaultDate.setDate(defaultDate.getDate() + 7)
    setFollowUpDate(defaultDate.toISOString().split('T')[0])
    setFollowUpTime('')
    setFollowUpReason('')
    setFollowUpNotes('')
    setShowFollowUpModal(true)
  }

  const createFollowUp = async () => {
    if (!followUpDate) {
      toast.error('Vui lòng chọn ngày hẹn tái khám')
      return
    }
    try {
      setCreatingFollowUp(true)
      const payload = {
        encounter_id: followUpEncounterId,
        scheduled_date: followUpDate,
        ...(followUpTime && { scheduled_time: followUpTime }),
        ...(followUpReason && { reason: followUpReason }),
        ...(followUpNotes && { notes: followUpNotes })
      }
      await followUpService.create(payload)
      toast.success('Đã tạo lịch hẹn tái khám thành công!')
      setShowFollowUpModal(false)
      const res = await doctorPatientService.getRecord(patientId)
      setData(res)
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Không thể tạo lịch hẹn tái khám')
    } finally {
      setCreatingFollowUp(false)
    }
  }

  const addDiagnosis = async () => {
    if (!manageEncounterId || !diag.code) return
    try {
      setSaving(true)
      await doctorEncounterService.addDiagnosis(manageEncounterId, diag)
      setDiag({ code: '', description: '' })
      const res = await doctorPatientService.getRecord(patientId)
      setData(res)
      toast.success('Đã thêm chẩn đoán')
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Không thêm được chẩn đoán')
    } finally {
      setSaving(false)
    }
  }

  const loadLabPackagesForAdd = async () => {
    try {
      const pkgs = await labPackageService.getActive()
      setLabPackages(pkgs || [])
    } catch {
      setLabPackages([])
    }
  }

  const addLab = async () => {
    if (!manageEncounterId) return
    if (!lab.test_name && selectedPackageIdsForAdd.size === 0) return
    try {
      setSaving(true)
      const ops = []
      if (lab.test_name) {
        ops.push(doctorEncounterService.addLabOrder(manageEncounterId, lab))
      }
      if (selectedPackageIdsForAdd.size) {
        for (const id of Array.from(selectedPackageIdsForAdd)) {
          ops.push(doctorEncounterService.addLabOrder(manageEncounterId, { package_id: id }))
        }
      }
      if (ops.length) {
        await Promise.all(ops)
      }
      setLab({ test_name: '', notes: '' })
      setSelectedPackageIdsForAdd(new Set())
      setLabPkgSearchForAdd('')
      const res = await doctorPatientService.getRecord(patientId)
      setData(res)
      toast.success('Đã thêm xét nghiệm')
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Không thêm được xét nghiệm')
    } finally {
      setSaving(false)
    }
  }

  const openPrescription = async (encounterId) => {
    setManageEncounterId(encounterId)
    setMedModal(true)
    setItems([])
    try { const list = await doctorPrescriptionService.listMedications(); setMeds(list || []) } catch { setMeds([]) }
  }

  const addItem = (med) => {
    if (!med) return
    if (items.find(it => it.medication_id === med.id)) return
    setItems([...items, {
      medication_id: med.id,
      name: med.name,
      unit: med.unit || '',
      unit_price: med.unit_price || 0,
      quantity: 1,
      dosage: '',
      frequency: '',
      duration_days: '',
      time_of_day: [] // Array of 'morning', 'afternoon', 'evening'
    }])
  }

  const updateItem = (idx, field, value) => {
    const next = items.slice()
    if (field === 'time_of_day') {
      // Toggle time of day
      const currentTimes = next[idx].time_of_day || []
      const timeIndex = currentTimes.indexOf(value)
      if (timeIndex > -1) {
        currentTimes.splice(timeIndex, 1)
      } else {
        currentTimes.push(value)
      }
      next[idx] = { ...next[idx], time_of_day: [...currentTimes] }
    } else {
      next[idx] = { ...next[idx], [field]: value }
    }
    setItems(next)
  }

  const savePrescription = async () => {
    if (!manageEncounterId || !items.length) return
    try {
      setSaving(true)
      const invalids = items.filter(it => (Number(it.quantity) || 0) <= 0 || isNaN(Number(it.quantity)) || (it.duration_days !== '' && isNaN(Number(it.duration_days))) || (Number(it.duration_days) || 0) < 0)
      if (invalids.length) {
        toast.error('Vui lòng kiểm tra số lượng (>0) và số ngày (>=0)')
        setSaving(false)
        return
      }
      const payload = {
        encounter_id: manageEncounterId,
        patient_id: Number(patientId),
        items: items.map(it => ({
          medication_id: it.medication_id,
          quantity: Number(it.quantity) || 0,
          dosage: it.dosage || '',
          frequency: it.frequency || '',
          duration_days: Number(it.duration_days) || 0,
          time_of_day: it.time_of_day || [],
          unit_price: Number(it.unit_price) || 0
        }))
      }
      await doctorPrescriptionService.createPrescription(payload)
      setMedModal(false)
      const res = await doctorPatientService.getRecord(patientId)
      setData(res)
      toast.success('Đã lưu đơn thuốc thành công')
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Không lưu được đơn thuốc')
    } finally {
      setSaving(false)
    }
  }

  return (
    <DoctorLayout>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 via-white to-purple-50 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Patient Info Header */}
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50">
            <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-8 py-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>

              <div className="relative z-10">
                <h1 className="text-3xl font-bold text-white mb-4 flex items-center">
                  <User className="h-8 w-8 mr-3" />
                  Hồ sơ bệnh án
                </h1>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-blue-100">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    <span className="font-semibold">Họ tên:</span> {p.full_name || '—'}
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    <span className="font-semibold">SĐT:</span> {p.phone || '—'}
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <span className="font-semibold">Giới tính:</span> {p.gender || '—'}
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span className="font-semibold">Ngày sinh:</span> {p.dob ? new Date(p.dob).toLocaleDateString('vi-VN') : '—'}
                  </div>
                </div>
                {p.address && (
                  <div className="mt-3 flex items-center gap-2 text-blue-100">
                    <MapPin className="h-4 w-4" />
                    <span className="font-semibold">Địa chỉ:</span> {p.address}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Appointments */}
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50">
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                <Clock className="h-6 w-6 mr-2 text-blue-600" />
                Cuộc hẹn gần đây
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Thời gian</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Phòng</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Bác sĩ</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {data.appointments?.map(a => (
                    <tr key={a.id} className="hover:bg-blue-50/30 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {a.AppointmentSlot?.start_at ? new Date(a.AppointmentSlot.start_at).toLocaleString('vi-VN') : ''}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{a.AppointmentSlot?.Room?.name || '—'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{a.AppointmentSlot?.Doctor?.Profile?.full_name || '—'}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full border-2 ${getStatusBadgeClass(a.status)}`}>
                          {getStatusVietnamese(a.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {!data.appointments?.length && (
                    <tr>
                      <td className="px-6 py-8 text-center text-gray-500" colSpan={4}>
                        <Clock className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                        <p>Không có dữ liệu</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Encounters */}
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50">
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                <Stethoscope className="h-6 w-6 mr-2 text-green-600" />
                Lần khám (Encounters)
              </h2>
              <button
                onClick={openCreateModal}
                className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-4 py-2 rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 flex items-center"
              >
                <Plus className="h-5 w-5 mr-2" />
                Tạo lần khám mới
              </button>
            </div>
            <div className="p-6 space-y-6">
              {data.encounters?.map(e => {
                const total = calculateEncounterTotal(e)
                return (
                  <div key={e.id} className="bg-gradient-to-br from-gray-50 to-white rounded-2xl border-2 border-gray-200 p-6 hover:shadow-lg transition-all">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="text-sm text-gray-600 mb-2">
                          <div className="flex items-center gap-2 mb-1">
                            <Clock className="h-4 w-4 text-blue-600" />
                            <span className="font-semibold">Bắt đầu:</span> {new Date(e.started_at).toLocaleString('vi-VN')}
                          </div>
                          {e.ended_at && (
                            <div className="flex items-center gap-2">
                              <CheckCircle className="h-4 w-4 text-green-600" />
                              <span className="font-semibold">Kết thúc:</span> {new Date(e.ended_at).toLocaleString('vi-VN')}
                            </div>
                          )}
                          <div className="mt-2 flex items-center gap-2">
                            <Stethoscope className="h-4 w-4 text-purple-600" />
                            <span className="font-semibold">Bác sĩ khám:</span> {e.Doctor?.Profile?.full_name || 'N/A'}
                          </div>
                        </div>
                      </div>
                      {e.ended_at && total > 0 && (
                        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-4 min-w-[200px]">
                          <div className="flex items-center gap-2 mb-2">
                            <Calculator className="h-5 w-5 text-green-600" />
                            <span className="text-sm font-semibold text-gray-700">Tổng chi phí</span>
                          </div>
                          <div className="text-2xl font-bold text-green-700 flex items-center">
                            <DollarSign className="h-6 w-6 mr-1" />
                            {total.toLocaleString('vi-VN')}₫
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Summary */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-semibold text-gray-900 flex items-center">
                          <FileText className="h-4 w-4 mr-2 text-blue-600" />
                          Kết luận:
                        </div>
                        {editingSummary[e.id] ? (
                          <div className="flex gap-2">
                            <button
                              onClick={async () => {
                                try {
                                  await doctorEncounterService.updateSummary(e.id, editingSummary[e.id])
                                  const res = await doctorPatientService.getRecord(patientId)
                                  setData(res)
                                  const newEditing = { ...editingSummary }
                                  delete newEditing[e.id]
                                  setEditingSummary(newEditing)
                                  toast.success('Đã cập nhật kết luận')
                                } catch (err) {
                                  toast.error(err?.response?.data?.message || 'Không thể cập nhật kết luận')
                                }
                              }}
                              className="px-3 py-1.5 text-xs bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all font-semibold flex items-center"
                            >
                              <Save className="h-3 w-3 mr-1" />
                              Lưu
                            </button>
                            <button
                              onClick={() => {
                                const newEditing = { ...editingSummary }
                                delete newEditing[e.id]
                                setEditingSummary(newEditing)
                              }}
                              className="px-3 py-1.5 text-xs bg-gray-400 text-white rounded-lg hover:bg-gray-500 transition-all font-semibold flex items-center"
                            >
                              <X className="h-3 w-3 mr-1" />
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingSummary({ ...editingSummary, [e.id]: e.summary || '' })
                            }}
                            className="px-3 py-1.5 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all font-semibold flex items-center"
                          >
                            <Edit className="h-3 w-3 mr-1" />
                            Chỉnh sửa
                          </button>
                        )}
                      </div>
                      {editingSummary[e.id] !== undefined ? (
                        <textarea
                          value={editingSummary[e.id]}
                          onChange={(ev) => {
                            setEditingSummary({ ...editingSummary, [e.id]: ev.target.value })
                          }}
                          rows={3}
                          className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                          placeholder="Nhập kết luận..."
                        />
                      ) : (
                        <div className="text-sm text-gray-700 bg-gradient-to-br from-gray-50 to-white p-4 rounded-xl min-h-[3rem] border border-gray-200">
                          {e.summary || <span className="text-gray-400 italic">Chưa có kết luận</span>}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 mb-4">
                      <button
                        onClick={() => { setManageEncounterId(e.id) }}
                        disabled={Boolean(e.ended_at)}
                        className={`px-4 py-2 rounded-xl font-semibold transition-all ${e.ended_at
                            ? 'opacity-50 cursor-not-allowed bg-gray-200 text-gray-500'
                            : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md hover:shadow-lg'
                          }`}
                      >
                        Chọn để thêm
                      </button>
                      <button
                        onClick={() => openPrescription(e.id)}
                        disabled={Boolean(e.ended_at)}
                        className={`px-4 py-2 rounded-xl font-semibold transition-all shadow-md hover:shadow-lg ${e.ended_at
                            ? 'opacity-50 cursor-not-allowed bg-emerald-200 text-gray-500'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                      >
                        <Pill className="h-4 w-4 inline mr-1" />
                        Tạo đơn thuốc
                      </button>
                      <button
                        onClick={() => printPrescription(e, p)}
                        disabled={!e.Prescriptions?.length}
                        className={`px-4 py-2 rounded-xl font-semibold transition-all shadow-md hover:shadow-lg ${!e.Prescriptions?.length
                            ? 'opacity-50 cursor-not-allowed bg-gray-200 text-gray-500'
                            : 'bg-blue-500 text-white hover:bg-blue-600'
                          }`}
                      >
                        <Printer className="h-4 w-4 inline mr-1" />
                        In Đơn
                      </button>
                      {!e.ended_at && (
                        <button
                          onClick={async () => {
                            try {
                              await doctorEncounterService.completeEncounter(e.id)
                              const res = await doctorPatientService.getRecord(patientId)
                              setData(res)
                              if (manageEncounterId === e.id) setManageEncounterId(null)
                              toast.success('Đã hoàn thành lần khám')
                            } catch (err) {
                              toast.error(err?.response?.data?.message || 'Không thể hoàn thành lần khám')
                            }
                          }}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:from-green-700 hover:to-emerald-700 transition-all font-semibold shadow-md hover:shadow-lg"
                        >
                          <CheckCircle className="h-4 w-4 inline mr-1" />
                          Hoàn thành lần khám
                        </button>
                      )}
                      {e.ended_at && (
                        <button
                          onClick={() => openFollowUpModal(e.id)}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-700 hover:to-indigo-700 transition-all font-semibold shadow-md hover:shadow-lg"
                        >
                          <Calendar className="h-4 w-4 inline mr-1" />
                          Hẹn tái khám
                        </button>
                      )}
                    </div>

                    {/* Diagnoses */}
                    {!!e.Diagnoses?.length && (
                      <div className="mb-4">
                        <div className="font-semibold text-gray-900 mb-2 flex items-center">
                          <Award className="h-4 w-4 mr-2 text-orange-600" />
                          Chẩn đoán
                        </div>
                        <div className="space-y-2">
                          {e.Diagnoses.map(d => (
                            <div key={d.id} className="bg-gradient-to-r from-orange-50 to-orange-100 border border-orange-200 rounded-xl p-3 text-sm">
                              <span className="font-semibold text-orange-800">{d.code}</span> - <span className="text-gray-700">{d.description}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Prescriptions */}
                    {!!e.Prescriptions?.length && (
                      <div className="mb-4">
                        <div className="font-semibold text-gray-900 mb-2 flex items-center">
                          <Pill className="h-4 w-4 mr-2 text-green-600" />
                          Đơn thuốc
                        </div>
                        {e.Prescriptions.map(pr => (
                          <div key={pr.id} className="bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-4 mb-3">
                            <div className="space-y-3">
                              {pr.PrescriptionItems?.map(it => {
                                const itemTotal = (Number(it.quantity) || 0) * (Number(it.unit_price) || 0)
                                const timeOfDay = it.time_of_day || []
                                return (
                                  <div key={it.id} className="bg-white rounded-lg p-4 border border-green-200">
                                    <div className="flex items-start justify-between mb-2">
                                      <div className="flex-1">
                                        <div className="font-bold text-gray-900 mb-1">{it.Medication?.name || 'Thuốc'}</div>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-gray-600">
                                          <div><span className="font-semibold">Số lượng:</span> {it.quantity || 0} {it.Medication?.unit || ''}</div>
                                          <div><span className="font-semibold">Liều dùng:</span> {it.dosage || '-'}</div>
                                          <div><span className="font-semibold">Số lần/ngày:</span> {it.frequency || '-'}</div>
                                          <div><span className="font-semibold">Số ngày:</span> {it.duration_days || 0}</div>
                                        </div>
                                        {timeOfDay.length > 0 && (
                                          <div className="mt-2 flex items-center gap-2">
                                            <span className="text-xs font-semibold text-gray-600">Uống vào:</span>
                                            <div className="flex gap-2">
                                              {timeOfDay.includes('morning') && (
                                                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-lg text-xs font-semibold flex items-center">
                                                  <Sun className="h-3 w-3 mr-1" />
                                                  Sáng
                                                </span>
                                              )}
                                              {timeOfDay.includes('afternoon') && (
                                                <span className="px-2 py-1 bg-orange-100 text-orange-800 rounded-lg text-xs font-semibold flex items-center">
                                                  <Sun className="h-3 w-3 mr-1" />
                                                  Trưa
                                                </span>
                                              )}
                                              {timeOfDay.includes('evening') && (
                                                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-lg text-xs font-semibold flex items-center">
                                                  <Moon className="h-3 w-3 mr-1" />
                                                  Chiều
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                      <div className="text-right">
                                        <div className="text-sm text-gray-600">Đơn giá</div>
                                        <div className="text-lg font-bold text-green-700">
                                          {(Number(it.unit_price) || 0).toLocaleString('vi-VN')}₫
                                        </div>
                                        <div className="text-sm text-gray-600 mt-1">Thành tiền</div>
                                        <div className="text-xl font-bold text-green-700">
                                          {itemTotal.toLocaleString('vi-VN')}₫
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                            <div className="mt-3 pt-3 border-t border-green-200 flex justify-end">
                              <div className="text-right">
                                <div className="text-sm text-gray-600 mb-1">Tổng tiền thuốc</div>
                                <div className="text-2xl font-bold text-green-700">
                                  {pr.PrescriptionItems?.reduce((sum, it) => {
                                    return sum + ((Number(it.quantity) || 0) * (Number(it.unit_price) || 0))
                                  }, 0).toLocaleString('vi-VN')}₫
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Lab Orders */}
                    {!!e.LabOrders?.length && (
                      <div className="mb-4">
                        <div className="font-semibold text-gray-900 mb-2 flex items-center">
                          <FlaskConical className="h-4 w-4 mr-2 text-purple-600" />
                          Xét nghiệm
                        </div>
                        <div className="space-y-2">
                          {e.LabOrders.map(lo => {
                            const statusMap = { 'ordered': 'pending', 'processing': 'in_progress', 'completed': 'completed', 'cancelled': 'cancelled' }
                            const statusKey = statusMap[lo.status] || lo.status
                            const statusViMap = { 'pending': 'Chờ xử lý', 'in_progress': 'Đang xử lý', 'completed': 'Hoàn thành', 'cancelled': 'Đã hủy', 'ordered': 'Đã đặt' }
                            const displayStatus = statusViMap[statusKey] || statusKey
                            const statusClass = statusKey === 'completed'
                              ? 'bg-gradient-to-r from-green-100 to-green-200 text-green-800 border-green-300'
                              : statusKey === 'in_progress'
                                ? 'bg-gradient-to-r from-blue-100 to-blue-200 text-blue-800 border-blue-300'
                                : statusKey === 'cancelled'
                                  ? 'bg-gradient-to-r from-red-100 to-red-200 text-red-800 border-red-300'
                                  : 'bg-gradient-to-r from-yellow-100 to-yellow-200 text-yellow-800 border-yellow-300'
                            return (
                              <div key={lo.id} className="bg-gradient-to-br from-purple-50 to-indigo-50 border-2 border-purple-200 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="text-sm font-semibold text-gray-900">{lo.LabPackage?.name || lo.test_name}</div>
                                  <div className="flex items-center gap-3">
                                    {lo.LabPackage && lo.status !== 'cancelled' && (
                                      <div className="text-right">
                                        <div className="text-xs text-gray-600">Giá</div>
                                        <div className="text-sm font-bold text-purple-700">
                                          {(Number(lo.LabPackage.price) || 0).toLocaleString('vi-VN')}₫
                                        </div>
                                      </div>
                                    )}
                                    <span className={`px-3 py-1 text-xs font-bold rounded-full border-2 ${statusClass}`}>
                                      {displayStatus}
                                    </span>
                                  </div>
                                </div>
                                {lo.LabResult && (
                                  <div className="mt-3 pt-3 border-t border-purple-200 text-sm text-gray-700">
                                    {lo.LabResult.result_value && (
                                      <div>Giá trị: <span className="font-semibold">{lo.LabResult.result_value}</span> {lo.LabResult.result_unit || ''}</div>
                                    )}
                                    {lo.LabResult.reference_range && (
                                      <div>Tham chiếu: {lo.LabResult.reference_range}</div>
                                    )}
                                    {lo.LabResult.result_text && (
                                      <div className="mt-1">Ghi chú: {lo.LabResult.result_text}</div>
                                    )}
                                    {lo.LabResult.file_url && (
                                      <div className="mt-1">
                                        <a href={lo.LabResult.file_url} target="_blank" rel="noreferrer" className="text-blue-600 underline hover:text-blue-800">
                                          Xem file
                                        </a>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                        {e.LabOrders.some(lo => lo.LabPackage && lo.status !== 'cancelled') && (
                          <div className="mt-3 pt-3 border-t border-purple-200 flex justify-end">
                            <div className="text-right">
                              <div className="text-sm text-gray-600 mb-1">Tổng tiền xét nghiệm</div>
                              <div className="text-2xl font-bold text-purple-700">
                                {e.LabOrders
                                  .filter(lo => lo.LabPackage && lo.status !== 'cancelled')
                                  .reduce((sum, lo) => sum + (Number(lo.LabPackage.price) || 0), 0)
                                  .toLocaleString('vi-VN')}₫
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
              {!data.encounters?.length && (
                <div className="text-center py-12 text-gray-500">
                  <Stethoscope className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium">Chưa có encounter</p>
                </div>
              )}
            </div>
          </div>

          {/* Create Encounter Modal */}
          {showCreateModal && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border-2 border-white/50">
                <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-4 rounded-t-3xl">
                  <h3 className="text-xl font-bold text-white flex items-center">
                    <Plus className="h-6 w-6 mr-2" />
                    Tạo lần khám mới
                  </h3>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Ghi chú</label>
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      rows={2}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all bg-white"
                      placeholder="Ví dụ: Khám tổng quát"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <div className="font-semibold mb-2 text-gray-700">Chẩn đoán ban đầu</div>
                      <input
                        value={initDiag.code}
                        onChange={e => setInitDiag({ ...initDiag, code: e.target.value })}
                        className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 mb-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                        placeholder="Mã ICD"
                      />
                      <input
                        value={initDiag.description}
                        onChange={e => setInitDiag({ ...initDiag, description: e.target.value })}
                        className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                        placeholder="Mô tả"
                      />
                    </div>
                    <div>
                      <div className="font-semibold mb-2 text-gray-700">Xét nghiệm ban đầu</div>
                      <input
                        value={labPkgSearch}
                        onChange={e => setLabPkgSearch(e.target.value)}
                        className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 mb-2 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white"
                        placeholder="Tìm gói theo tên..."
                      />
                      <div className="max-h-40 overflow-auto border-2 border-gray-200 rounded-xl">
                        {labPackages
                          .filter(p => !labPkgSearch || (p.name || '').toLowerCase().includes(labPkgSearch.toLowerCase()))
                          .map(p => (
                            <label key={p.id} className="flex items-start gap-3 p-3 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0">
                              <input
                                type="checkbox"
                                checked={selectedPackageIds.has(p.id)}
                                onChange={() => {
                                  const n = new Set(selectedPackageIds)
                                  n.has(p.id) ? n.delete(p.id) : n.add(p.id)
                                  setSelectedPackageIds(n)
                                }}
                                className="mt-1 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                              />
                              <div className="flex-1">
                                <div className="text-sm font-semibold text-gray-900">{p.name}
                                  <span className="text-purple-600 font-bold ml-2">
                                    ({parseInt(p.price).toLocaleString('vi-VN')}₫)
                                  </span>
                                </div>
                                <div className="text-xs text-gray-600">{Array.isArray(p.tests) ? p.tests.join(', ') : ''}</div>
                              </div>
                            </label>
                          ))}
                        {!labPackages.length && (
                          <div className="p-4 text-sm text-gray-500 text-center">Chưa có gói xét nghiệm</div>
                        )}
                      </div>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prescribeAfterCreate}
                      onChange={e => setPrescribeAfterCreate(e.target.checked)}
                      className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                    />
                    Kê đơn ngay sau khi tạo
                  </label>
                </div>
                <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
                  <button
                    onClick={() => setShowCreateModal(false)}
                    className="px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-all font-semibold"
                  >
                    Hủy
                  </button>
                  <button
                    disabled={creating}
                    onClick={createEncounter}
                    className={`px-6 py-3 rounded-xl text-white font-semibold transition-all shadow-lg hover:shadow-xl ${creating
                        ? 'bg-gray-300 cursor-not-allowed'
                        : 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700'
                      }`}
                  >
                    {creating ? 'Đang tạo...' : 'Tạo'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Manage Encounter Section */}
          {!!manageEncounterId && !data.encounters?.find(x => x.id === manageEncounterId)?.ended_at && (
            <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl p-6 border-2 border-white/50">
              <div className="mb-4">
                <h3 className="text-lg font-bold text-gray-900 flex items-center">
                  <Sparkles className="h-5 w-5 mr-2 text-blue-600" />
                  Quản lý lần khám
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="font-semibold mb-3 text-gray-900 flex items-center">
                    <Award className="h-4 w-4 mr-2 text-orange-600" />
                    Chẩn đoán
                  </div>
                  <div className="space-y-3">
                    <input
                      value={diag.code}
                      onChange={e => setDiag({ ...diag, code: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all bg-white"
                      placeholder="Mã ICD"
                    />
                    <input
                      value={diag.description}
                      onChange={e => setDiag({ ...diag, description: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all bg-white"
                      placeholder="Mô tả"
                    />
                    <button
                      disabled={saving || !diag.code}
                      onClick={addDiagnosis}
                      className={`w-full px-4 py-3 rounded-xl text-white font-semibold transition-all shadow-md hover:shadow-lg ${saving || !diag.code
                          ? 'bg-gray-300 cursor-not-allowed'
                          : 'bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800'
                        }`}
                    >
                      Thêm chẩn đoán
                    </button>
                  </div>
                </div>
                <div>
                  <div className="font-semibold mb-3 text-gray-900 flex items-center">
                    <FlaskConical className="h-4 w-4 mr-2 text-purple-600" />
                    Xét nghiệm
                  </div>
                  <div className="space-y-3">
                    <input
                      value={lab.test_name}
                      onChange={e => setLab({ ...lab, test_name: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white"
                      placeholder="Tên xét nghiệm (tùy chọn)"
                    />
                    <input
                      value={lab.notes}
                      onChange={e => setLab({ ...lab, notes: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white"
                      placeholder="Ghi chú"
                    />
                    <div className="mt-3">
                      <div className="font-semibold mb-2 text-gray-700">Hoặc chọn gói xét nghiệm</div>
                      <button
                        onClick={loadLabPackagesForAdd}
                        className="text-sm text-purple-600 hover:text-purple-800 font-semibold mb-2"
                      >
                        Tải danh sách gói
                      </button>
                      <input
                        value={labPkgSearchForAdd}
                        onChange={e => setLabPkgSearchForAdd(e.target.value)}
                        className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 mb-2 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white"
                        placeholder="Tìm gói theo tên..."
                      />
                      <div className="max-h-40 overflow-auto border-2 border-gray-200 rounded-xl">
                        {labPackages
                          .filter(p => !labPkgSearchForAdd || (p.name || '').toLowerCase().includes(labPkgSearchForAdd.toLowerCase()))
                          .map(p => (
                            <label key={p.id} className="flex items-start gap-3 p-3 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0">
                              <input
                                type="checkbox"
                                checked={selectedPackageIdsForAdd.has(p.id)}
                                onChange={() => {
                                  const n = new Set(selectedPackageIdsForAdd)
                                  n.has(p.id) ? n.delete(p.id) : n.add(p.id)
                                  setSelectedPackageIdsForAdd(n)
                                }}
                                className="mt-1 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                              />
                              <div className="flex-1">
                                <div className="text-sm font-semibold text-gray-900">{p.name}
                                  <span className="text-purple-600 font-bold ml-2">
                                    ({parseInt(p.price).toLocaleString('vi-VN')}₫)
                                  </span>
                                </div>
                                <div className="text-xs text-gray-600">{Array.isArray(p.tests) ? p.tests.join(', ') : ''}</div>
                              </div>
                            </label>
                          ))}
                        {!labPackages.length && (
                          <div className="p-4 text-sm text-gray-500 text-center">Chưa có gói xét nghiệm. Nhấn "Tải danh sách gói" để tải.</div>
                        )}
                      </div>
                    </div>
                    <button
                      disabled={saving || (!lab.test_name && selectedPackageIdsForAdd.size === 0)}
                      onClick={addLab}
                      className={`w-full px-4 py-3 rounded-xl text-white font-semibold transition-all shadow-md hover:shadow-lg ${saving || (!lab.test_name && selectedPackageIdsForAdd.size === 0)
                          ? 'bg-gray-300 cursor-not-allowed'
                          : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700'
                        }`}
                    >
                      Thêm xét nghiệm
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Prescription Modal */}
          {medModal && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto border-2 border-white/50">
                <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-4 rounded-t-3xl sticky top-0 z-10">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-white flex items-center">
                      <Pill className="h-6 w-6 mr-2" />
                      Kê đơn thuốc
                    </h3>
                    <button
                      onClick={() => setMedModal(false)}
                      className="bg-white/20 hover:bg-white/30 text-white p-2 rounded-lg transition-all"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <div className="font-semibold mb-3 text-gray-900">Danh sách thuốc</div>
                      <div className="border-2 border-gray-200 rounded-xl max-h-96 overflow-auto">
                        {meds.map(m => (
                          <div key={m.id} className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0">
                            <div className="flex-1">
                              <div className="text-sm font-semibold text-gray-900">{m.name}</div>
                              <div className="text-xs text-gray-600">Đơn vị: {m.unit || '-'} — Giá: {m.unit_price != null ? Number(m.unit_price).toLocaleString('vi-VN') : '-'}₫</div>
                              <div className="text-xs text-gray-600">Tồn: {m.stock_quantity != null ? Number(m.stock_quantity).toLocaleString('vi-VN') : '-'}</div>
                            </div>
                            <button
                              onClick={() => addItem(m)}
                              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all font-semibold text-sm"
                            >
                              Thêm
                            </button>
                          </div>
                        ))}
                        {!meds.length && (
                          <div className="p-6 text-sm text-gray-500 text-center">Không có thuốc</div>
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="font-semibold mb-3 text-gray-900">Đơn thuốc</div>
                      <div className="space-y-4 max-h-96 overflow-y-auto">
                        {items.map((it, idx) => {
                          const itemTotal = (Number(it.quantity) || 0) * (Number(it.unit_price) || 0)
                          return (
                            <div key={it.medication_id} className="border-2 border-gray-200 rounded-xl p-4 bg-gradient-to-br from-gray-50 to-white">
                              <div className="text-sm font-bold text-gray-900 mb-3">{it.name}</div>
                              <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-3">
                                <input
                                  type="number"
                                  min="0"
                                  step="0.5"
                                  value={it.quantity}
                                  onChange={e => updateItem(idx, 'quantity', e.target.value)}
                                  className={`border-2 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all ${(Number(it.quantity) || 0) <= 0 ? 'border-red-400' : 'border-gray-200'
                                    }`}
                                  placeholder="Số lượng"
                                />
                                <input
                                  value={it.unit || ''}
                                  disabled
                                  className="border-2 border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 text-gray-600"
                                  placeholder="Đơn vị"
                                />
                                <input
                                  value={it.dosage}
                                  onChange={e => updateItem(idx, 'dosage', e.target.value)}
                                  className="border-2 border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                                  placeholder="Liều dùng"
                                />
                                <input
                                  value={it.frequency}
                                  onChange={e => updateItem(idx, 'frequency', e.target.value)}
                                  className="border-2 border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                                  placeholder="Số lần/ngày"
                                />
                                <input
                                  value={it.duration_days}
                                  onChange={e => updateItem(idx, 'duration_days', e.target.value)}
                                  className={`border-2 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all ${(it.duration_days !== '' && (isNaN(Number(it.duration_days)) || Number(it.duration_days) < 0))
                                      ? 'border-red-400'
                                      : 'border-gray-200'
                                    }`}
                                  placeholder="Số ngày"
                                />
                              </div>

                              {/* Time of Day Selection */}
                              <div className="mb-3">
                                <div className="text-xs font-semibold text-gray-700 mb-2">Uống vào ca:</div>
                                <div className="flex gap-3">
                                  <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={(it.time_of_day || []).includes('morning')}
                                      onChange={() => updateItem(idx, 'time_of_day', 'morning')}
                                      className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
                                    />
                                    <span className="text-sm flex items-center px-3 py-1.5 bg-yellow-100 text-yellow-800 rounded-lg font-semibold">
                                      <Sun className="h-3 w-3 mr-1" />
                                      Sáng
                                    </span>
                                  </label>
                                  <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={(it.time_of_day || []).includes('afternoon')}
                                      onChange={() => updateItem(idx, 'time_of_day', 'afternoon')}
                                      className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                                    />
                                    <span className="text-sm flex items-center px-3 py-1.5 bg-orange-100 text-orange-800 rounded-lg font-semibold">
                                      <Sun className="h-3 w-3 mr-1" />
                                      Trưa
                                    </span>
                                  </label>
                                  <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={(it.time_of_day || []).includes('evening')}
                                      onChange={() => updateItem(idx, 'time_of_day', 'evening')}
                                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <span className="text-sm flex items-center px-3 py-1.5 bg-blue-100 text-blue-800 rounded-lg font-semibold">
                                      <Moon className="h-3 w-3 mr-1" />
                                      Chiều
                                    </span>
                                  </label>
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                                <div className="text-xs text-gray-600">
                                  Đơn giá: <span className="font-semibold">{(Number(it.unit_price) || 0).toLocaleString('vi-VN')}₫</span>
                                </div>
                                <div className="text-sm font-bold text-green-700">
                                  Thành tiền: {itemTotal.toLocaleString('vi-VN')}₫
                                </div>
                              </div>
                            </div>
                          )
                        })}
                        {!items.length && (
                          <div className="text-sm text-gray-500 text-center py-8">Chưa chọn thuốc</div>
                        )}
                      </div>
                      {items.length > 0 && (
                        <div className="mt-4 pt-4 border-t-2 border-gray-200">
                          <div className="flex items-center justify-between">
                            <span className="text-lg font-semibold text-gray-700">Tổng tiền thuốc:</span>
                            <span className="text-2xl font-bold text-green-700">
                              {items.reduce((sum, it) => {
                                return sum + ((Number(it.quantity) || 0) * (Number(it.unit_price) || 0))
                              }, 0).toLocaleString('vi-VN')}₫
                            </span>
                          </div>
                        </div>
                      )}
                      <div className="mt-6 flex justify-end">
                        <button
                          disabled={saving || !items.length}
                          onClick={savePrescription}
                          className={`px-6 py-3 rounded-xl text-white font-semibold transition-all shadow-lg hover:shadow-xl ${saving || !items.length
                              ? 'bg-gray-300 cursor-not-allowed'
                              : 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700'
                            }`}
                        >
                          {saving ? 'Đang lưu...' : 'Lưu đơn thuốc'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Follow-up Modal */}
          {showFollowUpModal && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md border-2 border-white/50">
                <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-4 rounded-t-3xl">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-white flex items-center">
                      <Calendar className="h-6 w-6 mr-2" />
                      Hẹn tái khám
                    </h3>
                    <button
                      onClick={() => setShowFollowUpModal(false)}
                      className="bg-white/20 hover:bg-white/30 text-white p-2 rounded-lg transition-all"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Ngày hẹn tái khám *</label>
                    <input
                      type="date"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Giờ hẹn (tùy chọn)</label>
                    <input
                      type="time"
                      value={followUpTime}
                      onChange={(e) => setFollowUpTime(e.target.value)}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Lý do tái khám (tùy chọn)</label>
                    <input
                      type="text"
                      value={followUpReason}
                      onChange={(e) => setFollowUpReason(e.target.value)}
                      placeholder="VD: Kiểm tra lại sau 1 tuần"
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Ghi chú (tùy chọn)</label>
                    <textarea
                      value={followUpNotes}
                      onChange={(e) => setFollowUpNotes(e.target.value)}
                      placeholder="Ghi chú thêm..."
                      rows={3}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white"
                    />
                  </div>
                  <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
                    <button
                      onClick={() => setShowFollowUpModal(false)}
                      className="px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-all font-semibold"
                      disabled={creatingFollowUp}
                    >
                      Hủy
                    </button>
                    <button
                      onClick={createFollowUp}
                      disabled={creatingFollowUp || !followUpDate}
                      className={`px-6 py-3 rounded-xl text-white font-semibold transition-all shadow-lg hover:shadow-xl ${creatingFollowUp || !followUpDate
                          ? 'bg-gray-300 cursor-not-allowed'
                          : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700'
                        }`}
                    >
                      {creatingFollowUp ? 'Đang tạo...' : 'Tạo lịch hẹn'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Back Button */}
          <div>
            <Link
              to="/doctor"
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl hover:from-gray-700 hover:to-gray-800 transition-all font-semibold shadow-lg hover:shadow-xl"
            >
              ← Quay lại Dashboard
            </Link>
          </div>
        </div>
      </div>
    </DoctorLayout>
  )
}

export default PatientRecord
