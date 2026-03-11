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
const datesFromMonday = (baseMonday, days = 7) => {
  const base = new Date(baseMonday)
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

const AdminDoctorScheduleEditOnly = () => {
  const { id } = useParams()
  const [rooms, setRooms] = useState([])
  const [roomId, setRoomId] = useState('')
  const [startTime, setStartTime] = useState('08:00')
  const [endTime, setEndTime] = useState('17:00')
  const [slotMinutes, setSlotMinutes] = useState(60)
  const [capacity, setCapacity] = useState(4)
  const [weekMonday, setWeekMonday] = useState(getMonday(new Date()))
  const [dates, setDates] = useState(datesFromMonday(getMonday(new Date()), 7))
  const [selectedDates, setSelectedDates] = useState([])
  const [daySlots, setDaySlots] = useState({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [requests, setRequests] = useState([])

  useEffect(() => {
    adminService.getRoomsAdmin().then(setRooms).catch(() => { })
    // load current week slots initially
    loadWeek(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    // load schedule requests for this doctor
    const loadReqs = async () => {
      try {
        const all = await adminService.listScheduleRequests()
        setRequests(Array.isArray(all) ? all.filter(r => String(r.doctor_id) === String(id)) : [])
      } catch { setRequests([]) }
    }
    loadReqs()
  }, [id])

  const loadWeek = async (offset) => {
    setLoading(true)
    try {
      const base = getMonday(new Date())
      const monday = new Date(base)
      monday.setDate(base.getDate() + offset * 7)
      const sunday = new Date(monday); sunday.setDate(sunday.getDate() + 6)
      setWeekMonday(monday)
      const week = datesFromMonday(monday, 7)
      setDates(week)
      setDates(week)
      // fetch existing slots for this week to prefill
      const slots = await adminService.getDoctorSlotsAdmin(id, { fromDate: monday.toISOString().split('T')[0], toDate: sunday.toISOString().split('T')[0] })
      const map = {}
      if (Array.isArray(slots)) {
        for (const sl of slots) {
          const sd = new Date(sl.start_at)
          const iso = sd.toISOString().split('T')[0]
          const sHH = pad(sd.getHours()); const sMM = pad(sd.getMinutes())
          const ed = new Date(sl.end_at)
          const eHH = pad(ed.getHours()); const eMM = pad(ed.getMinutes())
          const slot = { start: `${sHH}:${sMM}`, end: `${eHH}:${eMM}` }
          map[iso] = map[iso] || []
          map[iso].push(slot)
        }
      }
      setDaySlots(map)
      // Only select dates that have slots (or keep none if empty)
      setSelectedDates(Object.keys(map))
    } finally { setLoading(false) }
  }

  const slots = useMemo(() => generateSlots(startTime, endTime, slotMinutes), [startTime, endTime, slotMinutes])

  const toggleDate = (iso) => {
    if (selectedDates.includes(iso)) {
      // Uncheck day: remove from selected and delete slots
      setSelectedDates(prev => prev.filter(x => x !== iso))
      setDaySlots(prev => {
        const next = { ...prev }
        delete next[iso]
        return next
      })
    } else {
      // Check day: add to selected and fill all slots
      setSelectedDates(prev => [...prev, iso])
      setDaySlots(prev => ({ ...prev, [iso]: [...slots] }))
    }
  }

  const toggleCell = (iso, slot) => {
    // Enable clicking cell even if day is not checked yet
    if (!selectedDates.includes(iso)) {
      // First click on this day: Select day AND select this specific slot (not all)
      setSelectedDates(prev => [...prev, iso])
      setDaySlots(prev => ({ ...prev, [iso]: [slot] }))
      return
    }

    setDaySlots(prev => {
      const list = prev[iso] || []
      const exists = list.find(s => s.start === slot.start && s.end === slot.end)
      const next = exists
        ? list.filter(s => !(s.start === slot.start && s.end === slot.end))
        : [...list, slot]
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

  const applyFromRequest = (req) => {
    setRoomId(String(req.room_id))
    setStartTime(req.start_time)
    setEndTime(req.end_time)
    setSlotMinutes(req.slot_minutes)
    setCapacity(req.capacity)
    if (Array.isArray(req.week_dates)) {
      setSelectedDates(req.week_dates)
      // also move grid week to the request's week_start_date if provided
      if (req.week_start_date) {
        const m = new Date(req.week_start_date)
        setWeekMonday(m)
        const week = datesFromMonday(m, 7)
        setDates(week)
      }
    }
    setDaySlots(req.day_slots || {})
  }

  const approveRequest = async (reqId) => {
    setSaving(true)
    try {
      await adminService.reviewScheduleRequest(reqId, 'approve')
      alert('Đã duyệt yêu cầu và tạo lịch')
      // reload current week after approval
      await loadWeek(0)
      setRequests(prev => prev.map(r => r.id === reqId ? { ...r, status: 'approved' } : r))
    } catch (e) {
      alert(e.response?.data?.message || 'Duyệt thất bại')
    } finally { setSaving(false) }
  }

  const rejectRequest = async (reqId) => {
    setSaving(true)
    try {
      await adminService.reviewScheduleRequest(reqId, 'reject')
      alert('Đã từ chối yêu cầu')
      setRequests(prev => prev.map(r => r.id === reqId ? { ...r, status: 'rejected' } : r))
    } catch (e) {
      alert(e.response?.data?.message || 'Từ chối thất bại')
    } finally { setSaving(false) }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Chỉnh lịch bác sĩ #{id}</h1>
          <p className="text-gray-600">Tạo/Chỉnh lịch tuần cho bác sĩ</p>
        </div>
        <div className="flex gap-2">
          <Link to={`/admin/doctors/${id}/schedule`} className="px-4 py-2 border rounded-lg">Xem lịch hiện tại</Link>
          <Link to="/admin/doctors" className="px-4 py-2 border rounded-lg">Quay lại</Link>
        </div>
      </div>

      {/* Requests panel */}
      <div className="mb-6 bg-white rounded-xl shadow p-4 border border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Đăng ký lịch của bác sĩ</h2>
        </div>
        {requests.length === 0 ? (
          <div className="text-gray-600">Chưa có yêu cầu</div>
        ) : (
          <div className="space-y-3">
            {requests.map(r => (
              <div key={r.id} className="border rounded-lg p-3 flex items-center justify-between">
                <div>
                  <div className="font-medium">Tuần bắt đầu: {r.week_start_date}</div>
                  <div className="text-xs text-gray-600">
                    Trạng thái:{' '}
                    {r.status === 'pending' && <span className="text-yellow-600 font-semibold">Chưa xét</span>}
                    {r.status === 'approved' && <span className="text-green-600 font-semibold">Đã duyệt</span>}
                    {r.status === 'rejected' && <span className="text-red-600 font-semibold">Từ chối</span>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => applyFromRequest(r)} className="px-3 py-1 border rounded hover:bg-gray-50 text-sm">Xem/Áp dụng</button>
                  {r.status === 'pending' && (
                    <>
                      <button onClick={() => approveRequest(r.id)} disabled={saving} className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700 disabled:opacity-50">Duyệt</button>
                      <button onClick={() => rejectRequest(r.id)} disabled={saving} className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-50">Từ chối</button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mb-4 flex items-center gap-2">
        <span className="text-sm text-gray-600">Tuần:</span>
        <button onClick={() => loadWeek(0)} className="px-3 py-1.5 border rounded-lg text-sm hover:bg-gray-50">Hiện tại</button>
        <button onClick={() => loadWeek(1)} className="px-3 py-1.5 border rounded-lg text-sm hover:bg-gray-50">Tuần tới</button>
        <span className="text-sm text-gray-500 ml-2">Bắt đầu: {(() => { const d = weekMonday; return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` })()}</span>
      </div>

      <div className="bg-white rounded-xl shadow p-5 mb-6 grid grid-cols-1 md:grid-cols-6 gap-4 border border-gray-100">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Phòng</label>
          <select value={roomId} onChange={e => setRoomId(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500">
            <option value="">-- Chọn phòng --</option>
            {rooms.map(r => <option key={r.id} value={r.id}>{r.name || r.code}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Bắt đầu</label>
          <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Kết thúc</label>
          <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Phút/slot</label>
          <input type="number" min={10} step={5} value={slotMinutes} onChange={e => setSlotMinutes(Number(e.target.value))} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Sức chứa/slot</label>
          <input type="number" min={1} value={capacity} onChange={e => setCapacity(Number(e.target.value))} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500" />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow overflow-auto border border-gray-100">
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold tracking-wide text-gray-600 sticky left-0 bg-gray-50">Giờ</th>
              {dates.map(d => (
                <th key={d.iso} className="px-4 py-3 text-center text-xs font-semibold tracking-wide text-gray-600">
                  <label className="inline-flex items-center gap-2">
                    <input className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" type="checkbox" checked={selectedDates.includes(d.iso)} onChange={() => toggleDate(d.iso)} />
                    <span className="text-gray-800 text-sm font-medium">{d.label}</span>
                  </label>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slots.map((slot, idx) => (
              <tr key={idx} className="border-t hover:bg-gray-50/40">
                <td className="px-4 py-2 text-sm font-semibold sticky left-0 bg-white text-gray-800">{slot.start} - {slot.end}</td>
                {dates.map(d => {
                  const isOn = (daySlots[d.iso] || []).some(s => s.start === slot.start && s.end === slot.end)
                  const selectable = selectedDates.includes(d.iso)
                  return (
                    <td key={`${d.iso}-${idx}`} className="px-2 py-1 text-center">
                      <button
                        type="button"
                        disabled={!selectable}
                        onClick={() => toggleCell(d.iso, slot)}
                        className={`w-full px-2 py-2 border rounded-lg text-sm transition ${!selectable ? 'opacity-40 cursor-not-allowed' : isOn ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white hover:bg-gray-50 border-gray-300'}`}
                      >
                        {isOn ? '✓' : ''}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {error && <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg">{error}</div>}

      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={selectAll} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Chọn tất cả</button>
        <button type="button" onClick={clearAll} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Bỏ chọn</button>
        <Link to={`/admin/doctors/${id}/schedule`} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Hủy</Link>
        <button onClick={createSchedules} disabled={saving} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">{saving ? 'Đang lưu...' : 'Tạo lịch tuần (override)'}</button>
      </div>
    </div>
  )
}

export default AdminDoctorScheduleEditOnly


