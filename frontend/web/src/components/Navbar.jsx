// Component giao diện tái sử dụng (Button, Navbar,…)
import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'
import { LogOut, User, Menu, X, FileText, ChevronDown, Stethoscope, FlaskConical, Heart } from 'lucide-react'
import NotificationBell from './NotificationBell'

const Navbar = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [isMenuOpen, setIsMenuOpen] = React.useState(false)
  const [isBookingDropdownOpen, setIsBookingDropdownOpen] = React.useState(false)
  const dropdownRef = React.useRef(null)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  // Đóng dropdown khi click bên ngoài
  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsBookingDropdownOpen(false)
      }
    }

    if (isBookingDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isBookingDropdownOpen])

  // Ẩn Navbar khi ở trang admin
  const isAdminPage = window.location.pathname.startsWith('/admin')

  if (isAdminPage) {
    return null
  }

  return (
    <nav className="bg-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0 flex items-center">
              <span className="text-2xl font-bold text-blue-600">Medbooking</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-4">
            {/* Chỉ hiển thị menu cho PATIENT và chưa đăng nhập */}
            {(!user || (user.role !== 'DOCTOR' && user.role !== 'ADMIN' && user.role !== 'STAFF')) && (
              <>
                <Link to="/" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                  Home
                </Link>
                {user && user.role === 'PATIENT' && (
                  <div className="relative" ref={dropdownRef}>
                    <button
                      onClick={() => setIsBookingDropdownOpen(!isBookingDropdownOpen)}
                      className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium flex items-center"
                    >
                      Đặt lịch
                      <ChevronDown className={`h-4 w-4 ml-1 transition-transform ${isBookingDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isBookingDropdownOpen && (
                      <div className="absolute top-full left-0 mt-1 w-56 bg-white rounded-md shadow-lg z-50 border border-gray-200">
                        <Link
                          to="/doctors"
                          onClick={() => setIsBookingDropdownOpen(false)}
                          className="flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                        >
                          <Stethoscope className="h-4 w-4 mr-3" />
                          Đặt lịch khám bệnh
                        </Link>
                        <Link
                          to="/products?type=lab"
                          onClick={() => setIsBookingDropdownOpen(false)}
                          className="flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors border-t border-gray-100"
                        >
                          <FlaskConical className="h-4 w-4 mr-3" />
                          Đặt lịch xét nghiệm
                        </Link>
                        <Link
                          to="/products?type=health"
                          onClick={() => setIsBookingDropdownOpen(false)}
                          className="flex items-center px-4 py-3 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors border-t border-gray-100"
                        >
                          <Heart className="h-4 w-4 mr-3" />
                          Đặt lịch khám sức khỏe
                        </Link>
                      </div>
                    )}
                  </div>
                )}
                {user && (
                  <Link to="/booking/receipts" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">Phiếu đặt lịch</Link>
                )}
                {user && user.role === 'PATIENT' && (
                  <Link to="/dashboard" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium flex items-center">
                    <FileText className="h-4 w-4 mr-1" />
                    Hồ sơ khám bệnh
                  </Link>
                )}
              </>
            )}
            {user && user.role === 'DOCTOR' && (
              <>
                <Link to="/doctor" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                  Doctor Dashboard
                </Link>
              </>
            )}
            {user && user.role === 'STAFF' && (
              <>
                <Link to="/staff" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                  Staff Dashboard
                </Link>
                <Link to="/staff/cancellations" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                  Quản lý phiếu hủy
                </Link>
                <Link to="/staff/chat" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1">
                  <Menu className="w-4 h-4" />
                  Hỗ trợ trực tuyến
                </Link>
              </>
            )}

            {user ? (
              <div className="flex items-center space-x-4">
                {user.role === 'ADMIN' && (
                  <Link to="/admin/dashboard" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                    Admin Dashboard
                  </Link>
                )}
                {user.role === 'DOCTOR' && (
                  <Link to="/doctor" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                    Doctor
                  </Link>
                )}
                {user.role === 'STAFF' && (
                  <Link to="/staff" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                    Staff
                  </Link>
                )}
                {(user.role === 'PATIENT' || user.role === 'DOCTOR') && <NotificationBell />}
                <Link to="/profile" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                  <User className="h-5 w-5" />
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <Link to="/login" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                  Login
                </Link>
                <Link to="/register" className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700">
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-gray-700 hover:text-blue-600 p-2"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
              {/* Chỉ hiển thị menu cho PATIENT và chưa đăng nhập */}
              {(!user || (user.role !== 'DOCTOR' && user.role !== 'ADMIN' && user.role !== 'STAFF')) && (
                <>
                  <Link to="/" className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium">
                    Home
                  </Link>
                  {user && user.role === 'PATIENT' && (
                    <>
                      <div className="px-3 py-2 text-base font-medium text-gray-700">Đặt lịch</div>
                      <Link
                        to="/doctors"
                        onClick={() => setIsMenuOpen(false)}
                        className="text-gray-700 hover:text-blue-600 block px-6 py-2 rounded-md text-base font-medium flex items-center"
                      >
                        <Stethoscope className="h-4 w-4 mr-2" />
                        Đặt lịch khám bệnh
                      </Link>
                      <Link
                        to="/products?type=lab"
                        onClick={() => setIsMenuOpen(false)}
                        className="text-gray-700 hover:text-blue-600 block px-6 py-2 rounded-md text-base font-medium flex items-center"
                      >
                        <FlaskConical className="h-4 w-4 mr-2" />
                        Đặt lịch xét nghiệm
                      </Link>
                      <Link
                        to="/products?type=health"
                        onClick={() => setIsMenuOpen(false)}
                        className="text-gray-700 hover:text-blue-600 block px-6 py-2 rounded-md text-base font-medium flex items-center"
                      >
                        <Heart className="h-4 w-4 mr-2" />
                        Đặt lịch khám sức khỏe
                      </Link>
                    </>
                  )}
                  {user && (
                    <Link to="/booking/receipts" className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium">Phiếu đặt lịch</Link>
                  )}
                  {user && user.role === 'PATIENT' && (
                    <Link to="/dashboard" className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium flex items-center">
                      <FileText className="h-4 w-4 mr-2" />
                      Hồ sơ khám bệnh
                    </Link>
                  )}
                </>
              )}
              {user && user.role === 'DOCTOR' && (
                <>
                  <Link to="/doctor" className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium">
                    Doctor Dashboard
                  </Link>
                </>
              )}

              {user ? (
                <>
                  {user.role === 'ADMIN' && (
                    <Link to="/admin/dashboard" className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium">
                      Admin Dashboard
                    </Link>
                  )}
                  {user.role === 'DOCTOR' && (
                    <Link to="/doctor" className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium">
                      Doctor
                    </Link>
                  )}
                  {(user.role === 'PATIENT' || user.role === 'DOCTOR') && (
                    <div className="px-3 py-2">
                      <NotificationBell />
                    </div>
                  )}
                  <Link to="/profile" className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium">
                    Profile
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium w-full text-left"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="text-gray-700 hover:text-blue-600 block px-3 py-2 rounded-md text-base font-medium">
                    Login
                  </Link>
                  <Link to="/register" className="bg-blue-600 text-white block px-3 py-2 rounded-md text-base font-medium hover:bg-blue-700">
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}

export default Navbar
