// services/adminApi.js
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance with default config
const adminApi = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle responses
adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const adminService = {
  // Dashboard
  getDashboardStats: async () => {
    const response = await adminApi.get('/admin/dashboard');
    return response.data;
  },
  // Uploads
  uploadImage: async (file) => {
    const form = new FormData()
    form.append('image', file)
    const response = await adminApi.post('/upload/image', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
    return response.data
  },

  // Users
  getUsers: async (page = 1, limit = 10, search = '', role = '') => {
    const response = await adminApi.get('/admin/users', {
      params: { page, limit, search, role }
    });
    return response.data;
  },

  getUser: async (id) => {
    const response = await adminApi.get(`/admin/users/${id}`);
    return response.data;
  },

  updateUser: async (id, userData) => {
    const response = await adminApi.put(`/admin/users/${id}`, userData);
    return response.data;
  },

  deleteUser: async (id) => {
    const response = await adminApi.delete(`/admin/users/${id}`);
    return response.data;
  },

  // Roles
  getRoles: async () => {
    const response = await adminApi.get('/admin/roles');
    return response.data;
  },

  // Departments
  getDepartments: async () => {
    const response = await adminApi.get('/departments');
    return response.data;
  },

  getDepartment: async (id) => {
    const response = await adminApi.get(`/departments/${id}`);
    return response.data;
  },

  createDepartment: async (data) => {
    const response = await adminApi.post('/departments', data);
    return response.data;
  },

  updateDepartment: async (id, data) => {
    const response = await adminApi.put(`/departments/${id}`, data);
    return response.data;
  },

  deleteDepartment: async (id) => {
    const response = await adminApi.delete(`/departments/${id}`);
    return response.data;
  },

  // Specialties
  getSpecialties: async () => {
    const response = await adminApi.get('/specialties');
    return response.data;
  },

  getSpecialty: async (id) => {
    const response = await adminApi.get(`/specialties/${id}`);
    return response.data;
  },

  createSpecialty: async (data) => {
    const response = await adminApi.post('/specialties', data);
    return response.data;
  },

  updateSpecialty: async (id, data) => {
    const response = await adminApi.put(`/specialties/${id}`, data);
    return response.data;
  },

  deleteSpecialty: async (id) => {
    const response = await adminApi.delete(`/specialties/${id}`);
    return response.data;
  },

  // Doctors
  getDoctors: async () => {
    const response = await adminApi.get('/doctors');
    return response.data;
  },

  getDoctor: async (id) => {
    const response = await adminApi.get(`/doctors/${id}`);
    return response.data;
  },

  createDoctor: async (data) => {
    const response = await adminApi.post('/doctors', data);
    return response.data;
  },

  updateDoctor: async (id, data) => {
    const response = await adminApi.put(`/doctors/${id}`, data);
    return response.data;
  },

  deleteDoctor: async (id) => {
    const response = await adminApi.delete(`/doctors/${id}`);
    return response.data;
  },

  // Schedules (Admin)
  getRooms: async () => {
    const response = await adminApi.get('/doctor-schedules/rooms');
    return response.data;
  },

  // Rooms (Admin)
  getRoomsAdmin: async () => {
    const response = await adminApi.get('/rooms');
    return response.data;
  },
  createRoom: async (data) => {
    const response = await adminApi.post('/rooms', data);
    return response.data;
  },
  updateRoom: async (id, data) => {
    const response = await adminApi.put(`/rooms/${id}`, data);
    return response.data;
  },
  deleteRoom: async (id) => {
    const response = await adminApi.delete(`/rooms/${id}`);
    return response.data;
  },
  listScheduleRequests: async () => {
    const response = await adminApi.get('/doctor-schedules/requests');
    return response.data;
  },
  reviewScheduleRequest: async (id, action) => {
    const response = await adminApi.post(`/doctor-schedules/requests/${id}/review`, { action });
    return response.data;
  },
  // Admin create/update schedule for doctor
  createDoctorScheduleWeek: async (doctorId, payload) => {
    // Hit route mounted under /api/doctor-schedules
    const response = await adminApi.post(`/doctor-schedules/admin/doctors/${doctorId}/schedules`, payload);
    return response.data;
  },
  getDoctorSchedulesAdmin: async (doctorId, params = {}) => {
    const response = await adminApi.get(`/doctor-schedules/admin/doctors/${doctorId}/schedules`, { params });
    return response.data;
  },
  getDoctorSlotsAdmin: async (doctorId, params = {}) => {
    const response = await adminApi.get(`/doctor-schedules/admin/doctors/${doctorId}/slots`, { params });
    return response.data;
  },
  // Bookings
  getAllBookings: async () => {
    const response = await adminApi.get('/booking')
    return response.data
  },

  // Medications (Admin)
  getMedications: async () => {
    const response = await adminApi.get('/medications')
    return response.data
  },
  createMedication: async (data) => {
    const response = await adminApi.post('/medications', data)
    return response.data
  },
  updateMedication: async (id, data) => {
    const response = await adminApi.put(`/medications/${id}`, data)
    return response.data
  },
  deleteMedication: async (id) => {
    const response = await adminApi.delete(`/medications/${id}`)
    return response.data
  },

  // Billing
  getWaitingPaymentEncounters: async () => {
    const response = await adminApi.get('/billing/encounters/waiting-payment')
    return response.data
  },
  createInvoice: async (payload) => {
    const response = await adminApi.post('/billing/invoices', payload)
    return response.data
  },
  getInvoice: async (id) => {
    const response = await adminApi.get(`/billing/invoices/${id}`)
    return response.data
  },
  createPayment: async (payload) => {
    const response = await adminApi.post('/billing/payments', payload)
    return response.data
  },
  generateQRCode: async (invoiceId) => {
    const response = await adminApi.post(`/billing/invoices/${invoiceId}/generate-qr`)
    return response.data
  },

  // Statistics
  getRevenueStatistics: async (type = 'month', year, month) => {
    const params = { type };
    if (year) params.year = year;
    if (month) params.month = month;
    const response = await adminApi.get('/admin/statistics/revenue', { params });
    return response.data;
  },
};

export default adminApi;

