// Gọi API tới backend (axios hoặc fetch)
import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      // Only redirect if not already on login page
      if (!window.location.pathname.includes('/login')) {
        const message = error.response?.status === 403 
          ? 'Bạn không có quyền truy cập. Vui lòng đăng nhập lại với tài khoản phù hợp'
          : 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại'
        console.error(message)
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        // Don't auto-redirect, let the component handle it with toast
      }
    }
    return Promise.reject(error)
  }
)

// Auth service
export const authService = {
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password })
    return response.data
  },

  register: async (name, email, password) => {
    const response = await api.post('/auth/register', { name, email, password })
    return response.data
  },

  getProfile: async () => {
    const response = await api.get('/auth/profile')
    return response.data
  },

  updateProfile: async (userData) => {
    const response = await api.put('/auth/profile', userData)
    return response.data
  },
}

// Doctor schedule service
export const doctorScheduleService = {
  getRooms: async () => {
    const response = await api.get('/doctor-schedules/rooms')
    return response.data
  },
  getMySchedules: async (params = {}) => {
    const response = await api.get('/doctor-schedules/my-schedules', { params })
    return response.data
  },
  getMyRequests: async () => {
    const response = await api.get('/doctor-schedules/requests/mine')
    return response.data
  },
  submitScheduleRequest: async (payload) => {
    // payload: { room_id, week_start_date?, week_dates, start_time, end_time, slot_minutes, capacity, reason? }
    const response = await api.post('/doctor-schedules/requests', payload)
    return response.data
  },
  registerWeekly: async (payload) => {
    // direct create schedules (if allowed)
    const response = await api.post('/doctor-schedules/register-weekly', payload)
    return response.data
  },
  // Doctor appointments
  getMyAppointments: async (doctorId) => {
    const response = await api.get(`/doctor-schedules/doctors/${doctorId}/appointments`)
    return response.data
  },
}

// Doctor appointments (dashboard)
export const doctorAppointmentsService = {
  getToday: async () => {
    const response = await api.get('/doctor/appointments/today')
    return response.data
  },
  getWeek: async (weekStart) => {
    const params = weekStart ? { weekStart } : undefined
    const response = await api.get('/doctor/appointments/week', { params })
    return response.data
  },
  getAll: async () => {
    const response = await api.get('/doctor/appointments/all')
    return response.data
  },
  updateStatus: async (id, status) => {
    const response = await api.patch(`/doctor/appointments/${id}/status`, { status })
    return response.data
  }
}

// Doctor patient record
export const doctorPatientService = {
  getRecord: async (patientId) => {
    const response = await api.get(`/doctor/patients/${patientId}/record`)
    return response.data
  },
  createEncounter: async (patientId, payload = {}) => {
    // payload: { started_at?, note? }
    const response = await api.post(`/doctor/patients/${patientId}/encounters`, payload)
    return response.data
  }
}

// Encounter actions (diagnosis, lab)
export const doctorEncounterService = {
  addDiagnosis: async (encounterId, payload) => {
    // { code, description }
    const response = await api.post(`/doctor/encounters/${encounterId}/diagnoses`, payload)
    return response.data
  },
  addLabOrder: async (encounterId, payload) => {
    // { test_name, notes } or { package_id }
    const response = await api.post(`/doctor/encounters/${encounterId}/lab-orders`, payload)
    return response.data
  },
  completeEncounter: async (encounterId) => {
    const response = await api.patch(`/doctor/encounters/${encounterId}/complete`)
    return response.data
  },
  updateSummary: async (encounterId, summary) => {
    const response = await api.patch(`/doctor/encounters/${encounterId}/summary`, { summary })
    return response.data
  }
}

// Prescription actions
export const doctorPrescriptionService = {
  listMedications: async () => {
    const response = await api.get('/doctor/medications')
    return response.data
  },
  createPrescription: async (payload) => {
    // { encounter_id, patient_id, note?, items: [{ medication_id, quantity, unit_price?, dosage?, frequency?, duration_days? }] }
    const response = await api.post('/doctor/prescriptions', payload)
    return response.data
  },
  getPatientPrescriptionHistory: async (patientId) => {
    const response = await api.get(`/doctor/patients/${patientId}/prescriptions`)
    return response.data
  }
}

// Lab packages (for selecting test packages)
export const labPackageService = {
  getActive: async () => {
    const res = await api.get('/lab-packages', { params: { is_active: true } })
    if (Array.isArray(res.data) && res.data.length) return res.data
    const all = await api.get('/lab-packages')
    return all.data
  }
}

// Health packages
export const healthPackageService = {
  getActive: async () => {
    const res = await api.get('/health-packages', { params: { is_active: true } })
    if (Array.isArray(res.data) && res.data.length) return res.data
    const all = await api.get('/health-packages')
    return all.data
  }
}

// Product service
export const productService = {
  getAllProducts: async () => {
    const response = await api.get('/products')
    return response.data
  },

  getProductById: async (id) => {
    const response = await api.get(`/products/${id}`)
    return response.data
  },

  createProduct: async (productData) => {
    const response = await api.post('/products', productData)
    return response.data
  },

  updateProduct: async (id, productData) => {
    const response = await api.put(`/products/${id}`, productData)
    return response.data
  },

  deleteProduct: async (id) => {
    const response = await api.delete(`/products/${id}`)
    return response.data
  },
}

// Patient service
export const patientService = {
  getPrescriptionHistory: async () => {
    const response = await api.get('/patients/prescriptions/history')
    return response.data
  },
  getPrescriptionDetail: async (prescriptionId) => {
    const response = await api.get(`/patients/prescriptions/${prescriptionId}`)
    return response.data
  }
}

// Staff booking service
export const staffBookingService = {
  findPatient: async (phone, nationalId) => {
    const params = {}
    if (phone) params.phone = phone
    if (nationalId) params.national_id = nationalId
    const response = await api.get('/booking/staff/find-patient', { params })
    return response.data
  },
  bookForPatient: async (payload) => {
    // { slot_id, patient_phone?, patient_national_id?, patient_name?, reason? }
    const response = await api.post('/booking/staff/book', payload)
    return response.data
  },
  listAppointments: async (params = {}) => {
    // params: { status? }
    const response = await api.get('/booking', { params })
    return response.data
  },
  confirmCancel: async (id, payload = {}) => {
    // payload: { note? }
    const response = await api.post(`/booking/${id}/refund-confirm`, payload)
    return response.data
  },
  rejectCancel: async (id, payload = {}) => {
    const response = await api.post(`/booking/${id}/refund-reject`, payload)
    return response.data
  }
}

// Staff dashboard service
export const staffDashboardService = {
  getTodayStats: async () => {
    const response = await api.get('/staff/dashboard/today-stats')
    return response.data
  },
  getAllFollowUps: async (params = {}) => {
    const response = await api.get('/staff/dashboard/follow-ups', { params })
    return response.data
  }
}

// Follow-up service
export const followUpService = {
  create: async (payload) => {
    // { encounter_id, scheduled_date, scheduled_time?, reason?, notes? }
    const response = await api.post('/follow-up', payload)
    return response.data
  },
  confirm: async (id, appointmentId) => {
    const response = await api.patch(`/follow-up/${id}/confirm`, { appointment_id: appointmentId })
    return response.data
  },
  getPending: async (date) => {
    const params = date ? { date } : {}
    const response = await api.get('/follow-up/pending', { params })
    return response.data
  },
  getDoctorFollowUps: async (date, status) => {
    const params = {}
    if (date) params.date = date
    if (status) params.status = status
    const response = await api.get('/follow-up/doctor', { params })
    return response.data
  },
  getPatientFollowUps: async (status) => {
    const params = status ? { status } : {}
    const response = await api.get('/follow-up/patient', { params })
    return response.data
  },
  complete: async (id) => {
    const response = await api.patch(`/follow-up/${id}/complete`)
    return response.data
  }
}

// Department service
export const departmentService = {
  getAllDepartments: async () => {
    const response = await api.get('/departments')
    return response.data
  }
}

// Specialty service
export const specialtyService = {
  getAll: async () => {
    const response = await api.get('/specialties/public')
    return response.data
  }
}

// Doctor service - public
export const doctorService = {
  publicListDoctors: async (departmentId) => {
    const params = departmentId ? { department_id: departmentId } : {}
    const response = await api.get('/doctors/public/list', { params })
    return response.data
  }
}

// News Category service
export const newsCategoryService = {
  getAll: async (params = {}) => {
    const response = await api.get('/news-categories', { params })
    return response.data
  },
  getById: async (id) => {
    const response = await api.get(`/news-categories/${id}`)
    return response.data
  },
  create: async (data) => {
    const response = await api.post('/news-categories', data)
    return response.data
  },
  update: async (id, data) => {
    const response = await api.put(`/news-categories/${id}`, data)
    return response.data
  },
  delete: async (id) => {
    const response = await api.delete(`/news-categories/${id}`)
    return response.data
  }
}

// News service
export const newsService = {
  getAll: async (params = {}) => {
    const response = await api.get('/news', { params })
    return response.data
  },
  getById: async (id, params = {}) => {
    const response = await api.get(`/news/${id}`, { params })
    return response.data
  },
  create: async (data) => {
    const response = await api.post('/news', data)
    return response.data
  },
  update: async (id, data) => {
    const response = await api.put(`/news/${id}`, data)
    return response.data
  },
  delete: async (id) => {
    const response = await api.delete(`/news/${id}`)
    return response.data
  }
}

// Doctor schedule service - public slots
export const doctorSchedulePublicService = {
  getDoctorSlots: async (doctorId, date) => {
    const params = date ? { date } : {}
    const response = await api.get(`/doctor-schedules/public/doctors/${doctorId}/slots`, { params })
    return response.data
  }
}

// Notification service
export const notificationService = {
  getAll: async (params = {}) => {
    const response = await api.get('/notifications', { params })
    return response.data
  },
  markAsRead: async (id) => {
    const response = await api.patch(`/notifications/${id}/read`)
    return response.data
  },
  markAllAsRead: async () => {
    const response = await api.patch('/notifications/read-all')
    return response.data
  },
  delete: async (id) => {
    const response = await api.delete(`/notifications/${id}`)
    return response.data
  }
}

export default api
