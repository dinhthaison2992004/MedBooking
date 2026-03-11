// File gốc React app (chứa router, layout,…)
import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from 'react-query'
import { Toaster } from 'react-hot-toast'

// Components
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ChatWidget from './components/ChatWidget'
import AdminRoute from './components/AdminRoute'
import ProtectedRoute from './components/ProtectedRoute'
import DoctorRoute from './components/DoctorRoute'
import StaffRoute from './components/StaffRoute'
import { RoleRedirect, RoleRedirectHome } from './components/RoleRedirects'

// Pages
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import ProductList from './pages/ProductList'
import UserProfile from './pages/UserProfile'
import Dashboard from './pages/Dashboard'
import AdminDashboard from './pages/AdminDashboard'
import DoctorDashboard from './pages/DoctorDashboard'
import DoctorWeekAppointments from './pages/DoctorWeekAppointments'
import DoctorAppointmentsHistory from './pages/DoctorAppointmentsHistory'
import DoctorScheduleRegister from './pages/DoctorScheduleRegister'
import DoctorScheduleView from './pages/DoctorScheduleView'
import AdminUsers from './pages/AdminUsers'
import AdminDoctors from './pages/AdminDoctors'
import AdminDoctorScheduleEditor from './pages/AdminDoctorScheduleEditor'
import AdminDoctorScheduleEditOnly from './pages/AdminDoctorScheduleEditOnly'
import AdminDepartments from './pages/AdminDepartments'
import AdminSpecialties from './pages/AdminSpecialties'
import AdminRooms from './pages/AdminRooms'
import AdminBookings from './pages/AdminBookings'
import AdminLabPackages from './pages/AdminLabPackages'
import AdminHealthPackages from './pages/AdminHealthPackages'
import AdminMedications from './pages/AdminMedications'
// import AdminNewsCategories from './pages/AdminNewsCategories'
// import AdminNews from './pages/AdminNews'
import AdminStatistics from './pages/AdminStatistics'
import AdminFAQs from './pages/AdminFAQs'
import Test from './pages/Test'
import DoctorsList from './pages/DoctorsList'
import DoctorPublicBooking from './pages/DoctorPublicBooking'
import BookingReceipt from './pages/BookingReceipt'
import PackageBookingReceipt from './pages/PackageBookingReceipt'
import BookingReceipts from './pages/BookingReceipts'
import PatientRecord from './pages/PatientRecord'
import StaffDashboard from './pages/StaffDashboard'
import StaffOrders from './pages/StaffOrders'
import StaffLab from './pages/StaffLab'
import StaffFollowUps from './pages/StaffFollowUps'
import StaffPackageBookings from './pages/StaffPackageBookings'
import StaffCancellations from './pages/StaffCancellations'
import AdminStaff from './pages/AdminStaff'
import StaffChat from './pages/StaffChat'
import PatientPrescriptionHistory from './pages/PatientPrescriptionHistory'
import DoctorFollowUps from './pages/DoctorFollowUps'

// Hooks
import { AuthProvider } from './hooks/useAuth.jsx'
import { useAuth } from './hooks/useAuth.jsx'

// Create a client - moved inside component to avoid HMR issues
let queryClient = null
function getQueryClient() {
  if (!queryClient) {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          refetchOnWindowFocus: false,
        },
      },
    })
  }
  return queryClient
}

// App routes component - must be inside AuthProvider to use useAuth
function AppRoutes() {
  return (
    <Routes>
      {/* Redirect doctors away from home to their dashboard */}
      <Route path="/" element={<RoleRedirectHome><Home /></RoleRedirectHome>} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/products" element={<ProductList />} />
      <Route path="/doctors" element={<DoctorsList />} />
      <Route path="/doctors/:id/schedule" element={<DoctorPublicBooking />} />
      <Route path="/booking/receipt" element={<ProtectedRoute><BookingReceipt /></ProtectedRoute>} />
      <Route path="/package-booking/receipt" element={<ProtectedRoute><PackageBookingReceipt /></ProtectedRoute>} />
      <Route path="/booking/receipts" element={<ProtectedRoute><BookingReceipts /></ProtectedRoute>} />
      <Route path="/profile" element={<UserProfile />} />
      <Route path="/dashboard" element={<RoleRedirect><Dashboard /></RoleRedirect>} />

      {/* Admin Routes */}
      <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
      <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
      <Route path="/admin/statistics" element={<AdminRoute><AdminStatistics /></AdminRoute>} />
      <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
      <Route path="/admin/doctors" element={<AdminRoute><AdminDoctors /></AdminRoute>} />
      <Route path="/admin/doctors/:id/schedule" element={<AdminRoute><AdminDoctorScheduleEditor /></AdminRoute>} />
      <Route path="/admin/doctors/:id/schedule/edit" element={<AdminRoute><AdminDoctorScheduleEditOnly /></AdminRoute>} />
      <Route path="/admin/departments" element={<AdminRoute><AdminDepartments /></AdminRoute>} />
      <Route path="/admin/specialties" element={<AdminRoute><AdminSpecialties /></AdminRoute>} />
      <Route path="/admin/rooms" element={<AdminRoute><AdminRooms /></AdminRoute>} />
      <Route path="/admin/bookings" element={<AdminRoute><AdminBookings /></AdminRoute>} />
      <Route path="/admin/lab-packages" element={<AdminRoute><AdminLabPackages /></AdminRoute>} />
      <Route path="/admin/health-packages" element={<AdminRoute><AdminHealthPackages /></AdminRoute>} />
      <Route path="/admin/medications" element={<AdminRoute><AdminMedications /></AdminRoute>} />
      <Route path="/admin/staff" element={<AdminRoute><AdminStaff /></AdminRoute>} />
      {/* <Route path="/admin/news-categories" element={<AdminRoute><AdminNewsCategories /></AdminRoute>} /> */}
      {/* <Route path="/admin/news" element={<AdminRoute><AdminNews /></AdminRoute>} /> */}
      <Route path="/admin/faqs" element={<AdminRoute><AdminFAQs /></AdminRoute>} />

      {/* Doctor Routes */}
      <Route path="/doctor" element={<DoctorRoute><DoctorDashboard /></DoctorRoute>} />
      <Route path="/doctor/appointments/week" element={<DoctorRoute><DoctorWeekAppointments /></DoctorRoute>} />
      <Route path="/doctor/appointments/history" element={<DoctorRoute><DoctorAppointmentsHistory /></DoctorRoute>} />
      <Route path="/doctor/patients/:patientId/record" element={<DoctorRoute><PatientRecord /></DoctorRoute>} />
      <Route path="/doctor/schedule/register" element={<DoctorRoute><DoctorScheduleRegister /></DoctorRoute>} />
      <Route path="/doctor/schedule" element={<DoctorRoute><DoctorScheduleView /></DoctorRoute>} />
      <Route path="/doctor/follow-ups" element={<DoctorRoute><DoctorFollowUps /></DoctorRoute>} />

      {/* Staff Routes */}
      <Route path="/staff" element={<StaffRoute><StaffDashboard /></StaffRoute>} />
      <Route path="/staff/follow-ups" element={<StaffRoute><StaffFollowUps /></StaffRoute>} />
      <Route path="/staff/orders" element={<StaffRoute><StaffOrders /></StaffRoute>} />
      <Route path="/staff/lab" element={<StaffRoute><StaffLab /></StaffRoute>} />
      <Route path="/staff/package-bookings" element={<StaffRoute><StaffPackageBookings /></StaffRoute>} />
      <Route path="/staff/cancellations" element={<StaffRoute><StaffCancellations /></StaffRoute>} />
      <Route path="/staff/chat" element={<StaffRoute><StaffChat /></StaffRoute>} />

      {/* Patient Routes */}
      <Route path="/prescriptions/history" element={<PatientPrescriptionHistory />} />

      <Route path="/test" element={<Test />} />
    </Routes>
  )
}

function App() {
  console.log('🎯 App component rendering...')
  console.log('📍 Current path:', window.location.pathname)

  try {
    return (
      <QueryClientProvider client={getQueryClient()}>
        <AuthProvider>
          <Router>
            <div className="min-h-screen bg-gray-50">
              <Navbar />
              <main>
                <AppRoutes />
              </main>
              <ChatWidget />
              <Footer />
              <Toaster position="top-right" />
            </div>
          </Router>
        </AuthProvider>
      </QueryClientProvider>
    )
  } catch (error) {
    console.error('❌ Error in App component:', error)
    return (
      <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
        <h1 style={{ color: 'red' }}>❌ App Error</h1>
        <p><strong>Error:</strong> {error.message}</p>
        <pre style={{ background: '#f5f5f5', padding: '10px', borderRadius: '5px' }}>
          {error.stack}
        </pre>
      </div>
    )
  }
}

export default App
