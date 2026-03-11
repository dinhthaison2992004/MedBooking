import React from 'react'
import { Link, useLocation } from 'react-router-dom'

const StaffLayout = ({ children }) => {
  const location = useLocation()
  const isActive = (path) => location.pathname === path
  return (
    <div className="min-h-screen bg-gray-100 flex">
      <aside className="w-64 bg-white shadow-lg">
        <div className="h-16 flex items-center px-4 border-b"> 
          <span className="font-bold text-gray-900">Medbooking</span>
        </div>
        <nav className="py-4">
          <Link to="/staff" className={`block px-4 py-3 ${isActive('/staff') ? 'bg-blue-50 text-blue-600 border-r-4 border-blue-600' : 'text-gray-700 hover:bg-gray-50'}`}>Dashboard</Link>
          <Link to="/staff/follow-ups" className={`block px-4 py-3 ${isActive('/staff/follow-ups') ? 'bg-blue-50 text-blue-600 border-r-4 border-blue-600' : 'text-gray-700 hover:bg-gray-50'}`}>Xác nhận tái khám</Link>
          <Link to="/staff/orders" className={`block px-4 py-3 ${isActive('/staff/orders') ? 'bg-blue-50 text-blue-600 border-r-4 border-blue-600' : 'text-gray-700 hover:bg-gray-50'}`}>Đơn cần thanh toán</Link>
          <Link to="/staff/lab" className={`block px-4 py-3 ${isActive('/staff/lab') ? 'bg-blue-50 text-blue-600 border-r-4 border-blue-600' : 'text-gray-700 hover:bg-gray-50'}`}>Xét nghiệm</Link>
          <Link to="/staff/package-bookings" className={`block px-4 py-3 ${isActive('/staff/package-bookings') ? 'bg-blue-50 text-blue-600 border-r-4 border-blue-600' : 'text-gray-700 hover:bg-gray-50'}`}>Đặt gói dịch vụ</Link>
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  )
}

export default StaffLayout


