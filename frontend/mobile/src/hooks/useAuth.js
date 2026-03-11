// Custom React hooks (useAuth, useFetch,…)
import React, { createContext, useContext, useState, useEffect } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { authService } from '../services/api'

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
    checkAuthState()
  }, [])

  const checkAuthState = async () => {
    try {
      const token = await AsyncStorage.getItem('token')
      const userData = await AsyncStorage.getItem('user')
      
      if (token && userData) {
        const parsedUser = JSON.parse(userData)
        // Kiểm tra role - chỉ cho phép PATIENT
        if (parsedUser.user && parsedUser.user.role) {
          const userRole = parsedUser.user.role.toUpperCase()
          if (userRole !== 'PATIENT') {
            // Logout nếu không phải PATIENT
            console.log('⚠️ User is not PATIENT, logging out...')
            await AsyncStorage.multiRemove(['token', 'user'])
            setUser(null)
          } else {
            setUser(parsedUser)
          }
        } else {
          setUser(parsedUser)
        }
      }
    } catch (error) {
      console.error('Error checking auth state:', error)
    } finally {
      setLoading(false)
    }
  }

  const login = async (email, password) => {
    try {
      const response = await authService.login(email, password)
      const { token, ...userData } = response
      
      // Chỉ cho phép PATIENT đăng nhập vào mobile app
      if (userData.user && userData.user.role) {
        const userRole = userData.user.role.toUpperCase()
        if (userRole !== 'PATIENT') {
          throw new Error('Tài khoản này không thể đăng nhập vào ứng dụng mobile. Vui lòng sử dụng phiên bản web.')
        }
      }
      
      await AsyncStorage.setItem('token', token)
      await AsyncStorage.setItem('user', JSON.stringify(userData))
      setUser(userData)
      
      return response
    } catch (error) {
      throw new Error(error.response?.data?.message || error.message || 'Login failed')
    }
  }

  const register = async (name, email, password) => {
    try {
      const response = await authService.register(name, email, password)
      const { token, ...userData } = response
      
      // Kiểm tra role sau khi đăng ký (mặc định là PATIENT nhưng kiểm tra để chắc chắn)
      if (userData.user && userData.user.role) {
        const userRole = userData.user.role.toUpperCase()
        if (userRole !== 'PATIENT') {
          throw new Error('Tài khoản này không thể đăng nhập vào ứng dụng mobile.')
        }
      }
      
      await AsyncStorage.setItem('token', token)
      await AsyncStorage.setItem('user', JSON.stringify(userData))
      setUser(userData)
      
      return response
    } catch (error) {
      throw new Error(error.response?.data?.message || error.message || 'Registration failed')
    }
  }

  const logout = async () => {
    try {
      console.log('🚪 Logging out...')
      console.log('Current user before logout:', user)
      
      // Clear AsyncStorage first
      await AsyncStorage.multiRemove(['token', 'user'])
      
      // Clear state immediately
      setUser(null)
      
      console.log('✅ Logout successful - user cleared')
      
      // Verify AsyncStorage is cleared
      const tokenCheck = await AsyncStorage.getItem('token')
      const userCheck = await AsyncStorage.getItem('user')
      console.log('🔍 Token after logout:', tokenCheck)
      console.log('🔍 User after logout:', userCheck)
      
      // Force a small delay to ensure state updates
      await new Promise(resolve => setTimeout(resolve, 100))
      
    } catch (error) {
      console.error('❌ Error during logout:', error)
      // Force logout even if there's an error
      setUser(null)
      // Clear storage even if there's an error
      try {
        await AsyncStorage.multiRemove(['token', 'user'])
      } catch (storageError) {
        console.error('❌ Error clearing storage:', storageError)
      }
    }
  }

  const updateProfile = async (userData) => {
    try {
      const response = await authService.updateProfile(userData)
      const { token, ...updatedUser } = response
      
      await AsyncStorage.setItem('token', token)
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser))
      setUser(updatedUser)
      
      return response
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
