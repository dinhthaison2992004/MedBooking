// Gọi API đến backend
import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Platform } from 'react-native'

// 🔧 CẤU HÌNH API
// Không dùng expo-constants để tránh lỗi PlatformConstants trên thiết bị thật
// Ưu tiên EXPO_PUBLIC_API_URL trong .env, sau đó fallback theo nền tảng
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === 'android'
    ? 'http://10.0.2.2:5000/api'
    : 'http://localhost:5000/api')

// Helper to convert (possibly relative) image URL to absolute,
// phù hợp cả Web, emulator và thiết bị thật.
export const getImageUrl = (url) => {
  if (!url) return null

  // Nếu backend trả về URL tuyệt đối (http/https)
  if (/^https?:/i.test(url)) {
    // Web dùng luôn URL backend trả về (localhost:5000 OK)
    if (Platform.OS === 'web') return url

    // Mobile: nếu host là localhost/127.0.0.1/10.0.2.2 thì sửa lại theo API_BASE_URL
    try {
      const u = new URL(url)
      const localHosts = ['localhost', '127.0.0.1', '10.0.2.2']
      if (localHosts.includes(u.hostname)) {
        const apiBase = API_BASE_URL.replace(/\/api\/?$/, '')
        const baseWithoutProtocol = apiBase.replace(/^https?:\/\//, '')
        const [host] = baseWithoutProtocol.split('/')
        const isHttps = apiBase.startsWith('https://')

        u.protocol = isHttps ? 'https:' : 'http:'
        u.host = host

        const rewritten = u.toString()
        console.log('Image URL rewritten for mobile:', { original: url, rewritten, apiBase })
        return rewritten
      }
    } catch (e) {
      console.warn('Failed to rewrite absolute image URL:', url, e?.message)
    }

    // Nếu không phải localhost thì giữ nguyên
    return url
  }
  
  // Nếu là URL tương đối → build dựa trên base server
  let base = 'http://localhost:5000'
  if (Platform.OS !== 'web') {
    base = API_BASE_URL.replace(/\/api\/?$/, '')
  }
  
  const absoluteUrl = url.startsWith('/') ? `${base}${url}` : `${base}/${url}`
  console.log('Image URL conversion:', { original: url, platform: Platform.OS, base, absoluteUrl })
  return absoluteUrl
}

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 seconds timeout
})

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('token')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
        console.log('🔑 Added token to request:', config.url, token.substring(0, 20) + '...')
      } else {
        console.warn('⚠️ No token found for request:', config.url)
      }
    } catch (error) {
      console.error('Error getting token from AsyncStorage:', error)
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
  async (error) => {
    if (error.response?.status === 401) {
      // Handle logout for mobile
      try {
        await AsyncStorage.removeItem('token')
        await AsyncStorage.removeItem('user')
        // You might want to navigate to login screen here
      } catch (storageError) {
        console.error('Error clearing storage:', storageError)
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
  getProfile: async () => {
    const response = await api.get('/patients/profile')
    return response.data
  },

  updateProfile: async (profileData) => {
    const response = await api.put('/patients/profile', profileData)
    return response.data
  },

  getAppointments: async () => {
    const response = await api.get('/booking')
    return response.data
  },

  cancelAppointment: async (id, payload = {}) => {
    const response = await api.post(`/booking/${id}/cancel`, payload)
    return response.data
  },

  getPackageBookings: async () => {
    const response = await api.get('/booking/package')
    return response.data
  },

  bookAppointment: async (appointmentData) => {
    const response = await api.post('/patients/appointments', appointmentData)
    return response.data
  },

  getPrescriptionHistory: async () => {
    const response = await api.get('/patients/prescriptions/history')
    return response.data
  },
}

// Schedule/Slots service
export const scheduleService = {
  getPublicSlots: async (doctorId, fromDate, toDate) => {
    const response = await api.get(`/doctor-schedules/public/doctors/${doctorId}/slots`, {
      params: { fromDate, toDate }
    })
    return response.data
  }
}

// Lab packages service
export const labPackageService = {
  getAll: async () => {
    const response = await api.get('/lab-packages')
    return response.data
  },
  getActive: async () => {
    const response = await api.get('/lab-packages/active')
    return response.data
  },
  getById: async (id) => {
    const response = await api.get(`/lab-packages/${id}`)
    return response.data
  }
}

// Health packages service
export const healthPackageService = {
  getAll: async () => {
    const response = await api.get('/health-packages')
    return response.data
  },
  getActive: async () => {
    const response = await api.get('/health-packages/active')
    return response.data
  },
  getById: async (id) => {
    const response = await api.get(`/health-packages/${id}`)
    return response.data
  }
}

// Doctors (public)
export const doctorService = {
  getPublicList: async () => {
    const response = await api.get('/doctors/public/list')
    return response.data
  }
}

// Booking service
export const bookingService = {
  quickInsurance: async ({ slot_id, patient_name, patient_phone, patient_note }) => {
    const response = await api.post('/booking/quick/insurance', { slot_id, patient_name, patient_phone, patient_note })
    return response.data
  },
  bookWithSepay: async ({ slot_id, patient_name, patient_phone, patient_note }) => {
    const response = await api.post('/booking/sepay', { slot_id, patient_name, patient_phone, patient_note })
    return response.data
  },
  getAppointment: async (appointmentId) => {
    const response = await api.get(`/booking/${appointmentId}`)
    return response.data
  },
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
