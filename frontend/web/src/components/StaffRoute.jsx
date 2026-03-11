import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'
import StaffLayout from './StaffLayout'

const StaffRoute = ({ children }) => {
  const { user, loading } = useAuth()
  if (loading) return <div className="min-h-screen bg-gray-100 flex items-center justify-center">Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'STAFF') return <Navigate to="/dashboard" replace />
  return <StaffLayout>{children}</StaffLayout>
}

export default StaffRoute


