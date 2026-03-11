import React, { useEffect, useMemo, useState } from 'react'
import { doctorScheduleService } from '../services/api'
import DoctorLayout from '../components/DoctorLayout'
import { Calendar, ChevronLeft, ChevronRight, Clock, Sparkles } from 'lucide-react'

const pad = (n) => (n < 10 ? `0${n}` : `${n}`)
const getMonday = (d) => {
  const date = new Date(d)
  const day = date.getDay()
  const diff = (day === 0 ? -6 : 1 - day)
  date.setDate(date.getDate() + diff)
  date.setHours(0,0,0,0)
  return date
}
const datesFromMonday = (baseMonday, days = 7) => {
  const base = new Date(baseMonday)
  const out = []
  for (let i=0;i<days;i++) {
    const d = new Date(base)
    d.setDate(base.getDate()+i)
    const dow = ['CN','T2','T3','T4','T5','T6','T7'][d.getDay()]
    out.push({ iso: d.toISOString().split('T')[0], label: `${dow} (${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()})` })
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
    const b = new Date(cur.getTime() + slotMinutes*60000)
    if (b > e) break
    res.push({ start: a.toTimeString().slice(0,5), end: b.toTimeString().slice(0,5) })
    cur = b
  }
  return res
}

const DoctorScheduleView = () => {
  const [monday, setMonday] = useState(getMonday(new Date()))
  const [dates, setDates] = useState(datesFromMonday(getMonday(new Date()),7))
  const [schedules, setSchedules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const monIso = monday.toISOString().split('T')[0]
        const sun = new Date(monday); sun.setDate(sun.getDate()+6)
        const sunIso = sun.toISOString().split('T')[0]
        const res = await doctorScheduleService.getMySchedules({ fromDate: monIso, toDate: sunIso })
        setSchedules(Array.isArray(res) ? res : [])
        setDates(datesFromMonday(monday,7))
      } catch (e) {
        setError(e.response?.data?.message || 'Failed to load schedules')
      } finally { setLoading(false) }
    }
    load()
  }, [monday])

  const slotConfig = useMemo(() => {
    if (!schedules.length) return { start: '08:00', end: '17:00', minutes: 60 }
    const earliest = schedules.reduce((min, s) => (s.start_time < min ? s.start_time : min), schedules[0].start_time)
    const latest = schedules.reduce((max, s) => (s.end_time > max ? s.end_time : max), schedules[0].end_time)
    const freq = {}
    for (const s of schedules) { freq[s.slot_minutes] = (freq[s.slot_minutes]||0)+1 }
    const common = Number(Object.entries(freq).sort((a,b)=>b[1]-a[1])[0][0]) || 60
    return { start: earliest, end: latest, minutes: common }
  }, [schedules])

  const weekLabel = (() => {
    const dows = ['CN','T2','T3','T4','T5','T6','T7']
    const mon = new Date(monday)
    const sun = new Date(monday); sun.setDate(sun.getDate()+6)
    return `${dows[mon.getDay()]} (${pad(mon.getDate())}/${pad(mon.getMonth()+1)}/${mon.getFullYear()}) - ${dows[sun.getDay()]} (${pad(sun.getDate())}/${pad(sun.getMonth()+1)}/${sun.getFullYear()})`
  })()

  const goToPreviousWeek = () => {
    const prev = new Date(monday)
    prev.setDate(prev.getDate() - 7)
    setMonday(prev)
  }

  const goToNextWeek = () => {
    const next = new Date(monday)
    next.setDate(next.getDate() + 7)
    setMonday(next)
  }

  if (loading) {
    return (
      <DoctorLayout>
        <div className="min-h-[60vh] flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 text-lg">Đang tải lịch làm việc...</p>
          </div>
        </div>
      </DoctorLayout>
    )
  }

  return (
    <DoctorLayout>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 via-white to-purple-50 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50 mb-6">
            <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-8 py-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>
              
              <div className="relative z-10 flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <div className="bg-white/20 backdrop-blur-sm p-3 rounded-xl">
                    <Calendar className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-white mb-1 flex items-center">
                      <Sparkles className="h-6 w-6 mr-2" />
                      Lịch làm việc
                    </h1>
                    <p className="text-blue-100 text-lg flex items-center">
                      <Clock className="h-4 w-4 mr-2" />
                      {weekLabel}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <button 
                    onClick={goToPreviousWeek}
                    className="bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white p-2 rounded-lg transition-all"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button 
                    onClick={() => setMonday(getMonday(new Date()))}
                    className="bg-white text-blue-600 px-4 py-2 rounded-lg hover:bg-gray-50 transition-all font-semibold text-sm"
                  >
                    Tuần này
                  </button>
                  <button 
                    onClick={goToNextWeek}
                    className="bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white p-2 rounded-lg transition-all"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Schedule Table */}
          <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border-2 border-white/50">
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
                        <div className="flex flex-col items-center">
                          <span className="text-xs text-gray-500 mb-1">{d.label.split(' ')[0]}</span>
                          <span className="text-base">{d.label.split(' ').slice(1).join(' ')}</span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {generateSlots(slotConfig.start, slotConfig.end, slotConfig.minutes).map((slot, idx) => (
                    <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                      <td className="px-6 py-3 text-sm font-bold text-gray-800 sticky left-0 bg-white z-10 border-r border-gray-200">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                          {slot.start} - {slot.end}
                        </div>
                      </td>
                      {dates.map(col => {
                        const active = schedules.some(s => s.date === col.iso && slot.start >= s.start_time.slice(0,5) && slot.end <= s.end_time.slice(0,5))
                        return (
                          <td key={`${col.iso}-${idx}`} className="px-2 py-2 text-center">
                            <div className={`w-full px-3 py-3 border-2 rounded-xl text-sm font-semibold transition-all ${
                              active 
                                ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white border-blue-600 shadow-lg transform scale-105' 
                                : 'bg-white border-gray-200 text-transparent hover:border-gray-300'
                            }`}>
                              {active ? '✓' : ''}
                            </div>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!schedules.length && (
              <div className="p-12 text-center">
                <div className="bg-gray-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Calendar className="h-10 w-10 text-gray-400" />
                </div>
                <p className="text-gray-600 font-medium text-lg">Chưa có lịch trong tuần này</p>
                <p className="text-gray-500 text-sm mt-2">Vui lòng đăng ký lịch làm việc để bắt đầu</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DoctorLayout>
  )
}

export default DoctorScheduleView
