// File khởi chạy chính của app mobile
import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createStackNavigator } from '@react-navigation/stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StatusBar } from 'expo-status-bar'
import { Ionicons } from '@expo/vector-icons'

// Screens
import HomeScreen from './src/screens/HomeScreen'
import LoginScreen from './src/screens/LoginScreen'
import RegisterScreen from './src/screens/RegisterScreen'
import ProfileScreen from './src/screens/ProfileScreen'
import ProductListScreen from './src/screens/ProductListScreen'
import DashboardScreen from './src/screens/DashboardScreen'
import DoctorsListScreen from './src/screens/DoctorsListScreen'
import AppointmentsScreen from './src/screens/AppointmentsScreen'
import DoctorScheduleScreen from './src/screens/DoctorScheduleScreen'
import LabPackagesScreen from './src/screens/LabPackagesScreen'
import SepayPaymentScreen from './src/screens/SepayPaymentScreen'
import MedicalRecordsScreen from './src/screens/MedicalRecordsScreen'
import NotificationsScreen from './src/screens/NotificationsScreen'

// Context
import { AuthProvider, useAuth } from './src/hooks/useAuth'

// Create a client
const queryClient = new QueryClient()

const Stack = createStackNavigator()
const Tab = createBottomTabNavigator()

// Tab Navigator for authenticated users
function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline'
          } else if (route.name === 'Appointments') {
            iconName = focused ? 'calendar' : 'calendar-outline'
          } else if (route.name === 'Doctors') {
            iconName = focused ? 'people' : 'people-outline'
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline'
          }

          return <Ionicons name={iconName} size={size} color={color} />
        },
        tabBarActiveTintColor: '#0EA5E9',
        tabBarInactiveTintColor: '#94A3B8',
        headerShown: false,
        tabBarStyle: {
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
          borderTopWidth: 1,
          borderTopColor: '#E2E8F0',
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen} 
        options={{ tabBarLabel: 'Trang Chủ' }}
      />
      <Tab.Screen 
        name="Appointments" 
        component={AppointmentsScreen} 
        options={{ tabBarLabel: 'Lịch Khám' }}
      />
      <Tab.Screen 
        name="Doctors" 
        component={DoctorsListScreen} 
        options={{ tabBarLabel: 'Bác Sĩ' }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen} 
        options={{ tabBarLabel: 'Cá Nhân' }}
      />
    </Tab.Navigator>
  )
}

// Main App Navigator
function AppNavigator() {
  const { user, loading } = useAuth()

  // Show loading screen while checking auth state
  if (loading) {
    return null // or a loading component
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <>
            <Stack.Screen name="Main" component={TabNavigator} />
            <Stack.Screen name="DoctorSchedule" component={DoctorScheduleScreen} />
            <Stack.Screen name="LabPackages" component={LabPackagesScreen} />
            <Stack.Screen name="SepayPayment" component={SepayPaymentScreen} />
            <Stack.Screen name="MedicalRecords" component={MedicalRecordsScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StatusBar style="auto" />
        <AppNavigator />
      </AuthProvider>
    </QueryClientProvider>
  )
}
