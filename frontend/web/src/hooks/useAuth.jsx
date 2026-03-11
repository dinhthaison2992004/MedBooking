// Custom React hooks (useAuth, useFetch,…)
import React, { createContext, useContext, useState, useEffect } from 'react'
import { authService } from '../services/api'
import toast from 'react-hot-toast'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')
    
    if (token && userData) {
      try {
        setUser(JSON.parse(userData))
      } catch (error) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
      }
    }
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    try {
      const response = await authService.login(email, password)
      const { token, user: userData } = response
      
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(userData))
      setUser(userData)
      
      return response
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Login failed')
    }
  }

  const register = async (name, email, password) => {
    try {
      const response = await authService.register(name, email, password)
      const { token, user: userData } = response
      
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(userData))
      setUser(userData)
      
      return response
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Registration failed')
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    toast.success('Logged out successfully')
  }

  const updateProfile = async (userData) => {
    try {
      // Backend /auth/profile trả về object Profile, không trả token
      const profile = await authService.updateProfile(userData)

      // Giữ nguyên token hiện tại
      const currentToken = localStorage.getItem('token')

      // Cập nhật thông tin hiển thị trong context (name/phone/address/gender/dob)
      setUser((prev) => {
        const nextUser = {
          ...(prev || {}),
          name: profile.full_name || userData.name || prev?.name,
          phone: profile.phone ?? prev?.phone,
          address: profile.address ?? prev?.address,
          email: profile.email ?? prev?.email,
          gender: profile.gender ?? prev?.gender,
          dob: profile.dob ?? prev?.dob,
        }
        localStorage.setItem('user', JSON.stringify(nextUser))
        return nextUser
      })

      if (currentToken) {
        localStorage.setItem('token', currentToken)
      }

      return profile
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Profile update failed')
    }
  }

  const value = {
    user,
    login,
    register,
    logout,
    updateProfile,
    loading,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

