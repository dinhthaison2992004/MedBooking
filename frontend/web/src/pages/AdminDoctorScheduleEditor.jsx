import React, { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { adminService } from '../services/adminApi'

const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
const getMonday = (d) => {
  const date = new Date(d)
  const day = date.getDay()
  const diff = (day === 0 ? -6 : 1 - day)
  date.setDate(date.getDate() + diff)
  date.setHours(0, 0, 0, 0)
  return date
}
const datesFromThisMonday = (days = 7) => {
  const base = getMonday(new Date())
  const out = []
  for (let i = 0; i < days; i++) {
    const d = new Date(base)
    d.setDate(base.getDate() + i)
    const dow = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()]
    out.push({ iso: d.toISOString().split('T')[0], label: `${dow} (${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()})` })
  }
  return out
}
const generateSlots = (startTime, endTime, slotMinutes) => {
  const res = []
  const s = new Date(`2000-01-01 ${startTime}`)
  const e = new Date(`2000-01-01 ${endTime}`)
  let cur = new Date(s)
  while (cur < e) {
    const a = new Date(cur)
    const b = new Date(cur.getTime() + slotMinutes * 60000)
    if (b > e) break
    res.push({ start: a.toTimeString().slice(0, 5), end: b.toTimeString().slice(0, 5) })
    cur = b
  }
  return res
}

const AdminDoctorScheduleEditor = () => {
  const { id } = useParams() // doctorId
  const [rooms, setRooms] = useState([])
  const [roomId, setRoomId] = useState('')
  const [startTime, setStartTime] = useState('08:00')
  const [endTime, setEndTime] = useState('17:00')
  const [slotMinutes, setSlotMinutes] = useState(60)
  const [capacity, setCapacity] = useState(4)
  const [dates] = useState(datesFromThisMonday(7))
  const [selectedDates, setSelectedDates] = useState([])
  const [daySlots, setDaySlots] = useState({})
  // requests removed from view page per requirement
  const [currentSchedules, setCurrentSchedules] = useState([])
  const [currentSlots, setCurrentSlots] = useState([])
  const [viewStart, setViewStart] = useState('08:00')
  const [viewEnd, setViewEnd] = useState('17:00')
  const [viewSlotMinutes, setViewSlotMinutes] = useState(60)
  const [viewDates, setViewDates] = useState([]) // iso strings for the week (Mon..Sun)
  const [weekLabel, setWeekLabel] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const mondayDate = getMonday(new Date())
        const monday = mondayDate.toISOString().split('T')[0]
        const sunday = new Date(mondayDate); sunday.setDate(sunday.getDate() + 6)
        const [roomsRes, , cur] = await Promise.all([
          adminService.getRoomsAdmin(),
          // omit requests here
          adminService.getDoctorSchedulesAdmin(id, { fromDate: monday, toDate: sunday.toISOString().split('T')[0] })
        ])
        setRooms(Array.isArray(roomsRes) ? roomsRes : [])
        const curData = Array.isArray(cur) ? cur : []
        setCurrentSchedules(curData)
        // fetch slots to paint exact saved cells
        const slots = await adminService.getDoctorSlotsAdmin(id, { fromDate: monday, toDate: sunday.toISOString().split('T')[0] })
        setCurrentSlots(Array.isArray(slots) ? slots : [])
        if (curData.length) {
          const earliest = curData.reduce((min, s) => (s.start_time < min ? s.start_time : min), curData[0].start_time)
          const latest = curData.reduce((max, s) => (s.end_time > max ? s.end_time : max), curData[0].end_time)
          const slotFreq = {}
          for (const s of curData) { slotFreq[s.slot_minutes] = (slotFreq[s.slot_minutes] || 0) + 1 }
          const common = Object.entries(slotFreq).sort((a, b) => b[1] - a[1])[0][0]
          setViewStart(earliest)
          setViewEnd(latest)
          setViewSlotMinutes(Number(common) || 60)
          // ensure full week columns Mon..Sun
          const week = []
          for (let i = 0; i < 7; i++) { const d = new Date(mondayDate); d.setDate(mondayDate.getDate() + i); week.push(d.toISOString().split('T')[0]) }
          setViewDates(week)
        } else {
          const week = []
          for (let i = 0; i < 7; i++) { const d = new Date(mondayDate); d.setDate(mondayDate.getDate() + i); week.push(d.toISOString().split('T')[0]) }
          setViewDates(week)
        }
        // label range e.g., T2 (dd/mm/yyyy) - CN (dd/mm/yyyy)
        const dows = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
        const mon = new Date(mondayDate)
        const sun = new Date(mondayDate); sun.setDate(sun.getDate() + 6)
        const label = `${dows[mon.getDay()]} (${pad(mon.getDate())}/${pad(mon.getMonth() + 1)}/${mon.getFullYear()}) - ${dows[sun.getDay()]} (${pad(sun.getDate())}/${pad(sun.getMonth() + 1)}/${sun.getFullYear()})`
        setWeekLabel(label)
      } finally { setLoading(false) }
    }
    load()
  }, [id])

  const slots = useMemo(() => generateSlots(startTime, endTime, slotMinutes), [startTime, endTime, slotMinutes])

  const toggleDate = (iso) => {
    if (selectedDates.includes(iso)) {
      setSelectedDates(prev => prev.filter(x => x !== iso))
      setDaySlots(prev => {
        const next = { ...prev }
        delete next[iso]
        return next
      })
    } else {
      setSelectedDates(prev => [...prev, iso])
      setDaySlots(prev => ({ ...prev, [iso]: [...slots] }))
    }
  }

  const toggleCell = (iso, slot) => {
    if (!selectedDates.includes(iso)) {
      setSelectedDates(prev => [...prev, iso])
      setDaySlots(prev => ({ ...prev, [iso]: [slot] }))
      return
    }
    setDaySlots(prev => {
      const list = prev[iso] || []
      const exists = list.find(s => s.start === slot.start && s.end === slot.end)
      const next = exists ? list.filter(s => !(s.start === slot.start && s.end === slot.end)) : [...list, slot]
      return { ...prev, [iso]: next }
    })
  }

  const applyFromRequest = (req) => {
    setRoomId(String(req.room_id))
    setStartTime(req.start_time)
    setEndTime(req.end_time)
    setSlotMinutes(req.slot_minutes)
    setCapacity(req.capacity)
    setSelectedDates(req.week_dates)
    setDaySlots(req.day_slots || {})
  }

  const createSchedules = async () => {
    setError('')
    if (!roomId) { setError('Vui lòng chọn phòng'); return }
    if (selectedDates.length === 0) { setError('Vui lòng chọn ít nhất 1 ngày'); return }
    setSaving(true)
    try {
      await adminService.createDoctorScheduleWeek(id, {
        weekDates: selectedDates,
        start_time: startTime,
        end_time: endTime,
        slot_minutes: slotMinutes,
        capacity,
        room_id: roomId,
        day_slots: daySlots
      })
      alert('Đã tạo lịch tuần cho bác sĩ')
    } catch (e) {
      setError(e.response?.data?.message || 'Tạo lịch thất bại')
    } finally { setSaving(false) }
  }

  const approveRequest = async (reqId) => {
    setSaving(true)
    try {
      await adminService.reviewScheduleRequest(reqId, 'approve')
      alert('Đã duyệt yêu cầu và tạo lịch')
    } catch (e) { alert(e.response?.data?.message || 'Duyệt thất bại') }
    finally { setSaving(false) }
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Chỉnh lịch bác sĩ #{id}</h1>
          <p className="text-gray-600">Tạo/Chỉnh lịch tuần hoặc duyệt đăng ký của bác sĩ</p>
        </div>
        <Link to="/admin/doctors" className="px-4 py-2 border rounded-lg">Quay lại</Link>
      </div>

      {/* Current week schedules (grid view) */}
      <div className="mb-6 bg-white rounded-xl shadow border border-gray-100">
        <div className="px-4 py-3 border-b flex items-center justify-between">
          <div className="text-sm font-semibold text-gray-700">Lịch làm tuần hiện tại <span className="font-normal text-gray-500">{weekLabel}</span></div>
          <Link to={`/admin/doctors/${id}/schedule/edit`} className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">Chỉnh lịch bác sĩ</Link>
        </div>
        <div className="p-4 overflow-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold tracking-wide text-gray-600 sticky left-0 bg-gray-50">Giờ</th>
                {viewDates.map(iso => {
                  const d = new Date(iso)
                  const dows = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
                  const lbl = `${dows[d.getDay()]} (${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()})`
                  return (
                    <th key={iso} className="px-4 py-3 text-center text-xs font-semibold tracking-wide text-gray-600">{lbl}</th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {generateSlots(viewStart, viewEnd, viewSlotMinutes).map((slot, idx) => (
                <tr key={idx} className="border-t">
                  <td className="px-4 py-2 text-sm font-semibold sticky left-0 bg-white text-gray-800">{slot.start} - {slot.end}</td>
                  {viewDates.map(iso => {
                    // mark active if there is an appointment slot matching this exact half-open interval
                    const active = currentSlots.some(sl => {
                      const d = new Date(sl.start_at)
                      const dateIso = d.toISOString().split('T')[0]
                      if (dateIso !== iso) return false
                      const hhmmStart = `${pad(d.getHours())}:${pad(d.getMinutes())}`
                      const de = new Date(sl.end_at)
                      const hhmmEnd = `${pad(de.getHours())}:${pad(de.getMinutes())}`
                      return hhmmStart === slot.start && hhmmEnd === slot.end
                    })
                    return (
                      <td key={`${iso}-${idx}`} className="px-2 py-1 text-center">
                        <div className={`w-full px-2 py-2 border rounded-lg text-sm text-center ${active ? 'bg-blue-100 text-blue-700 border-blue-400 font-semibold' : 'bg-white border-gray-200 text-transparent'}`}>✓</div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {!currentSchedules.length && (
            <div className="text-gray-600 mt-3">Chưa có lịch trong tuần này</div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-1 gap-6"></div>
    </div>
  )
}

export default AdminDoctorScheduleEditor


