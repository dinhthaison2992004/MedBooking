import React from 'react'
import { doctorScheduleService } from '../services/api'
import DoctorLayout from '../components/DoctorLayout'
import { CalendarPlus, Building, Clock, Users, FileText, Sparkles, Save, X, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
const formatDate = (d) => {
  const year = d.getFullYear()
  const month = pad(d.getMonth() + 1)
  const day = pad(d.getDate())
  return `${year}-${month}-${day}`
}

const generateSlots = (startTime, endTime, slotMinutes) => {
  const out = []
  const start = new Date(`2000-01-01 ${startTime}`)
  const end = new Date(`2000-01-01 ${endTime}`)
  let cur = new Date(start)
  while (cur < end) {
    const a = new Date(cur)
    const b = new Date(cur.getTime() + slotMinutes * 60000)
    if (b > end) break
    out.push({ start: a.toTimeString().slice(0, 5), end: b.toTimeString().slice(0, 5) })
    cur = b
  }
  return out
}

const getNextMonday = () => {
  const today = new Date()
  const dayOfWeek = today.getDay()
  const nextMonday = new Date(today)
  const daysToAdd = ((1 + 7 - dayOfWeek) % 7) || 7
  nextMonday.setDate(today.getDate() + daysToAdd)
  nextMonday.setHours(0, 0, 0, 0)
  return nextMonday
}

const datesFromNextWeek = (days = 7) => {
  const baseMonday = getNextMonday()
  const arr = []
  for (let i = 0; i < days; i++) {
    const d = new Date(baseMonday)
    d.setDate(baseMonday.getDate() + i)
    const dow = ['CN','T2','T3','T4','T5','T6','T7'][d.getDay()]
    arr.push({
      iso: formatDate(d),
      label: `${dow} (${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()})`,
      isToday: false
    })
  }
  return arr
}

const DoctorScheduleRegister = () => {
  const [rooms, setRooms] = React.useState([])
  const [roomId, setRoomId] = React.useState('')
  const [startTime, setStartTime] = React.useState('08:00')
  const [endTime, setEndTime] = React.useState('17:00')
  const [slotMinutes, setSlotMinutes] = React.useState(60)
  const [capacity, setCapacity] = React.useState(4)
  const [reason, setReason] = React.useState('')
  const [dates, setDates] = React.useState(datesFromNextWeek(7))
  const [selectedDates, setSelectedDates] = React.useState(() => datesFromNextWeek(7).map(d => d.iso))
  const [daySlots, setDaySlots] = React.useState({})
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    doctorScheduleService.getRooms().then(setRooms).catch(() => {})
  }, [])

  const slots = React.useMemo(() => generateSlots(startTime, endTime, slotMinutes), [startTime, endTime, slotMinutes])

  const toggleDate = (iso) => {
    setSelectedDates(prev => prev.includes(iso) ? prev.filter(x => x !== iso) : [...prev, iso])
  }

  const toggleCell = (iso, slot) => {
    if (!selectedDates.includes(iso)) return
    setDaySlots(prev => {
      const list = prev[iso] || []
      const exists = list.find(s => s.start === slot.start && s.end === slot.end)
      const next = exists ? list.filter(s => !(s.start === slot.start && s.end === slot.end)) : [...list, slot]
      return { ...prev, [iso]: next }
    })
  }

  const selectAll = () => {
    const allDates = dates.map(d => d.iso)
    setSelectedDates(allDates)
    const full = {}
    for (const d of allDates) {
      full[d] = [...slots]
    }
    setDaySlots(full)
  }

  const clearAll = () => {
    setSelectedDates([])
    setDaySlots({})
  }

  const submit = async () => {
    setError('')
    if (!roomId) { 
      setError('Vui lòng chọn phòng')
      toast.error('Vui lòng chọn phòng')
      return 
    }
    if (selectedDates.length === 0) { 
      setError('Vui lòng chọn ít nhất 1 ngày')
      toast.error('Vui lòng chọn ít nhất 1 ngày')
      return 
    }
    setSaving(true)
    try {
      const nextWeekMonday = getNextMonday()
      const weekStartIso = formatDate(nextWeekMonday)
      const payload = {
        room_id: Number(roomId),
        week_dates: selectedDates,
        week_start_date: weekStartIso,
        start_time: startTime,
        end_time: endTime,
        slot_minutes: Number(slotMinutes),
        capacity: Number(capacity),
        ...(reason && { reason }),
        ...(Object.keys(daySlots).length > 0 && { day_slots: daySlots })
      }
      await doctorScheduleService.submitScheduleRequest(payload)
      toast.success('Đã gửi yêu cầu lịch làm việc thành công! Vui lòng chờ admin duyệt.')
      window.history.back()
    } catch (e) {
      const errorMsg = e.response?.data?.message || e.message || 'Gửi yêu cầu thất bại. Vui lòng kiểm tra kết nối backend.'
      setError(errorMsg)
      toast.error(errorMsg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <DoctorLayout>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 via-white to-purple-50 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50 mb-6">
            <div className="bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 px-8 py-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>
              
              <div className="relative z-10">
                <div className="flex items-center gap-4 mb-2">
                  <div className="bg-white/20 backdrop-blur-sm p-3 rounded-xl">
                    <CalendarPlus className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-white flex items-center">
                      <Sparkles className="h-6 w-6 mr-2" />
                      Đăng ký lịch làm việc
                    </h1>
                    <p className="text-emerald-100 text-lg mt-1">Chọn phòng, khung giờ và tích các slot theo từng ngày</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl p-6 mb-6 border-2 border-white/50">
            <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Building className="h-4 w-4 mr-2 text-blue-600" />
                  Phòng
                </label>
                <select 
                  value={roomId} 
                  onChange={e=>setRoomId(e.target.value)} 
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all bg-white"
                >
                  <option value="">-- Chọn phòng --</option>
                  {rooms.map(r => <option key={r.id} value={r.id}>{r.name || r.code}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Clock className="h-4 w-4 mr-2 text-green-600" />
                  Bắt đầu
                </label>
                <input 
                  type="time" 
                  value={startTime} 
                  onChange={e=>setStartTime(e.target.value)} 
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all bg-white" 
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Clock className="h-4 w-4 mr-2 text-red-600" />
                  Kết thúc
                </label>
                <input 
                  type="time" 
                  value={endTime} 
                  onChange={e=>setEndTime(e.target.value)} 
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all bg-white" 
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Phút/slot</label>
                <input 
                  type="number" 
                  min={10} 
                  step={5} 
                  value={slotMinutes} 
                  onChange={e=>setSlotMinutes(Number(e.target.value))} 
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white" 
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <Users className="h-4 w-4 mr-2 text-orange-600" />
                  Sức chứa/slot
                </label>
                <input 
                  type="number" 
                  min={1} 
                  value={capacity} 
                  onChange={e=>setCapacity(Number(e.target.value))} 
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all bg-white" 
                />
              </div>
              <div className="md:col-span-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center">
                  <FileText className="h-4 w-4 mr-2 text-indigo-600" />
                  Lý do (nếu nghỉ &gt; 1 ngày)
                </label>
                <input 
                  type="text" 
                  value={reason} 
                  onChange={e=>setReason(e.target.value)} 
                  className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white" 
                  placeholder="Nhập lý do nghỉ (nếu có)"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-4 bg-red-50 border-2 border-red-200 text-red-700 px-4 py-3 rounded-xl font-medium">{error}</div>
          )}

          {/* Schedule Grid */}
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50 mb-6">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 sticky left-0 bg-gradient-to-r from-gray-50 to-gray-100 z-10 border-r border-gray-200">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-blue-600" />
                        Giờ
                      </div>
                    </th>
                    {dates.map(d => (
                      <th key={d.iso} className="px-4 py-4 text-center text-sm font-bold text-gray-700 min-w-[140px]">
                        <label className="inline-flex items-center gap-2 justify-center cursor-pointer hover:opacity-80 transition-opacity">
                          <input 
                            className="rounded border-gray-300 text-green-600 focus:ring-green-500 w-5 h-5" 
                            type="checkbox" 
                            checked={selectedDates.includes(d.iso)} 
                            onChange={()=>toggleDate(d.iso)} 
                          />
                          <div className="flex flex-col items-center">
                            <span className="text-xs text-gray-500 mb-1">{d.label.split(' ')[0]}</span>
                            <span className="text-base">{d.label.split(' ').slice(1).join(' ')}</span>
                          </div>
                        </label>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {slots.map((slot, idx) => (
                    <tr key={idx} className="hover:bg-green-50/30 transition-colors">
                      <td className="px-6 py-3 text-sm font-bold text-gray-800 sticky left-0 bg-white z-10 border-r border-gray-200">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                          {slot.start} - {slot.end}
                        </div>
                      </td>
                      {dates.map(d => {
                        const isOn = (daySlots[d.iso] || []).some(s => s.start === slot.start && s.end === slot.end)
                        const selectable = selectedDates.includes(d.iso)
                        return (
                          <td key={`${d.iso}-${idx}`} className="px-2 py-2 text-center">
                            <button
                              type="button"
                              disabled={!selectable}
                              onClick={()=>toggleCell(d.iso, slot)}
                              className={`w-full px-3 py-3 border-2 rounded-xl text-sm font-semibold transition-all ${
                                !selectable 
                                  ? 'opacity-40 cursor-not-allowed bg-gray-50 border-gray-200' 
                                  : isOn 
                                    ? 'bg-gradient-to-br from-green-500 to-green-600 text-white border-green-600 shadow-lg transform scale-105' 
                                    : 'bg-white hover:bg-green-50 border-gray-300 hover:border-green-300'
                              }`}
                            >
                              {isOn ? <CheckCircle className="h-5 w-5 mx-auto" /> : ''}
                            </button>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Actions */}
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl p-6 border-2 border-white/50">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="text-sm text-gray-600">
                <p className="font-semibold mb-1">💡 Gợi ý:</p>
                <p>Tích vào tiêu đề ngày để bật/tắt ngày; bấm vào ô để chọn/bỏ slot.</p>
              </div>
              <div className="flex gap-3">
                <button 
                  type="button" 
                  onClick={selectAll} 
                  className="px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-all font-semibold"
                >
                  Chọn tất cả
                </button>
                <button 
                  type="button" 
                  onClick={clearAll} 
                  className="px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-all font-semibold"
                >
                  Bỏ chọn
                </button>
                <button 
                  onClick={()=>window.history.back()} 
                  className="px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-all font-semibold flex items-center"
                >
                  <X className="h-5 w-5 mr-2" />
                  Hủy
                </button>
                <button 
                  onClick={submit} 
                  disabled={saving} 
                  className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center"
                >
                  <Save className="h-5 w-5 mr-2" />
                  {saving ? 'Đang gửi...' : 'Gửi yêu cầu'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DoctorLayout>
  )
}

export default DoctorScheduleRegister
