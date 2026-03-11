import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'

export function RoleRedirect({ children }) {
  const { user } = useAuth()
  if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />
  if (user?.role === 'DOCTOR') return <Navigate to="/doctor" replace />
  if (user?.role === 'STAFF') return <Navigate to="/staff" replace />
  return children
}

export function RoleRedirectHome({ children }) {
  const { user } = useAuth()
  if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />
  if (user?.role === 'DOCTOR') return <Navigate to="/doctor" replace />
  if (user?.role === 'STAFF') return <Navigate to="/staff" replace />
  return children
}

