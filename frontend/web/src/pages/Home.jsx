// Các trang chính (Home, ProductList, UserProfile,…)
import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.jsx'
import api from '../services/api'
import { Calendar, Users, Shield, Zap, ChevronLeft, ChevronRight, Stethoscope, Heart, FlaskConical, User, Award, MapPin, Star } from 'lucide-react'

const Home = () => {
  const { user } = useAuth()
  const [currentSlide, setCurrentSlide] = useState(0)
  const [doctors, setDoctors] = useState([])
  const [loadingDoctors, setLoadingDoctors] = useState(true)

  // Hình ảnh carousel (có thể thay bằng URL thật)
  const slides = [
    {
      id: 1,
      title: 'Chăm sóc sức khỏe toàn diện',
      description: 'Hệ thống quản lý y tế hiện đại, đáng tin cậy',
      image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1f?w=1200&h=600&fit=crop',
      gradient: 'from-blue-600 to-indigo-700'
    },
    {
      id: 2,
      title: 'Đặt lịch khám bệnh dễ dàng',
      description: 'Chọn bác sĩ và thời gian phù hợp với bạn',
      image: 'https://images.unsplash.com/photo-1551601651-2a8555f1a136?w=1200&h=600&fit=crop',
      gradient: 'from-green-600 to-emerald-700'
    },
    {
      id: 3,
      title: 'Gói khám sức khỏe đa dạng',
      description: 'Nhiều lựa chọn gói khám phù hợp với nhu cầu',
      image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&h=600&fit=crop',
      gradient: 'from-purple-600 to-pink-700'
    },
    {
      id: 4,
      title: 'Xét nghiệm nhanh chóng',
      description: 'Dịch vụ xét nghiệm chất lượng, kết quả chính xác',
      image: 'https://images.unsplash.com/photo-1582719471384-894fbb16e074?w=1200&h=600&fit=crop',
      gradient: 'from-orange-600 to-red-700'
    }
  ]

  // Tự động chuyển slide mỗi 5 giây
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length)
    }, 5000)

    return () => clearInterval(interval)
  }, [slides.length])

  // Load doctors
  useEffect(() => {
    const loadDoctors = async () => {
      try {
        setLoadingDoctors(true)
        const res = await api.get('/doctor-schedules/public/available-doctors')
        const allDoctors = Array.isArray(res.data) ? res.data : []
        // Shuffle và lấy 3 bác sĩ ngẫu nhiên
        const shuffled = [...allDoctors].sort(() => 0.5 - Math.random())
        setDoctors(shuffled.slice(0, 3))
      } catch (e) {
        console.error('Failed to load doctors:', e)
        setDoctors([])
      } finally {
        setLoadingDoctors(false)
      }
    }
    loadDoctors()
  }, [])

  const getAvatarUrl = (doctor) => {
    if (doctor.Profile?.avatar_url) return doctor.Profile.avatar_url
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.Profile?.full_name || 'Doctor')}&background=random&size=200`
  }

  const goToSlide = (index) => {
    setCurrentSlide(index)
  }

  const goToPrevious = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)
  }

  const goToNext = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length)
  }

  return (
    <div className="min-h-screen">
      {/* Hero Carousel Section */}
      <section className="relative h-[600px] overflow-hidden">
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
          >
            <div
              className={`absolute inset-0 bg-gradient-to-r ${slide.gradient} opacity-90`}
            />
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: `url(${slide.image})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
            />
            <div className="relative z-20 h-full flex items-center justify-center">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white">
                <h1 className="text-4xl md:text-6xl font-bold mb-6 animate-fade-in">
                  {slide.title}
                </h1>
                <p className="text-xl md:text-2xl mb-8 text-white/90 max-w-3xl mx-auto">
                  {slide.description}
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link
                    to="/doctors"
                    className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-all transform hover:scale-105 shadow-lg"
                  >
                    Đặt lịch ngay
                  </Link>
                  {!user && (
                    <Link
                      to="/login"
                      className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-blue-600 transition-all transform hover:scale-105"
                    >
                      Đăng nhập
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Navigation Arrows */}
        <button
          onClick={goToPrevious}
          className="absolute left-4 top-1/2 -translate-y-1/2 z-30 bg-white/20 hover:bg-white/30 text-white p-3 rounded-full transition-all backdrop-blur-sm"
          aria-label="Slide trước"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button
          onClick={goToNext}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-30 bg-white/20 hover:bg-white/30 text-white p-3 rounded-full transition-all backdrop-blur-sm"
          aria-label="Slide tiếp"
        >
          <ChevronRight className="h-6 w-6" />
        </button>

        {/* Dots Indicator */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`h-3 rounded-full transition-all ${
                index === currentSlide
                  ? 'w-8 bg-white'
                  : 'w-3 bg-white/50 hover:bg-white/75'
              }`}
              aria-label={`Chuyển đến slide ${index + 1}`}
            />
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gradient-to-b from-white to-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Tại sao chọn Medbooking?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Giải pháp chăm sóc sức khỏe toàn diện được thiết kế cho nhu cầu y tế hiện đại
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center p-8 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-2">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                <Calendar className="h-10 w-10 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-3 text-gray-900">Đặt lịch dễ dàng</h3>
              <p className="text-gray-600 leading-relaxed">
                Quy trình đặt lịch đơn giản, nhanh chóng cho bệnh nhân và nhà cung cấp dịch vụ y tế
              </p>
            </div>

            <div className="text-center p-8 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-2">
              <div className="bg-gradient-to-br from-green-500 to-green-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                <Users className="h-10 w-10 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-3 text-gray-900">Quản lý bệnh nhân</h3>
              <p className="text-gray-600 leading-relaxed">
                Hệ thống quản lý hồ sơ và lịch sử bệnh nhân toàn diện, chi tiết
              </p>
            </div>

            <div className="text-center p-8 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-2">
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                <Shield className="h-10 w-10 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-3 text-gray-900">Bảo mật & Tuân thủ</h3>
              <p className="text-gray-600 leading-relaxed">
                Nền tảng tuân thủ quy định với bảo mật cấp doanh nghiệp
              </p>
            </div>

            <div className="text-center p-8 bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-2">
              <div className="bg-gradient-to-br from-orange-500 to-orange-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                <Zap className="h-10 w-10 text-white" />
              </div>
              <h3 className="text-xl font-semibold mb-3 text-gray-900">Nhanh & Đáng tin cậy</h3>
              <p className="text-gray-600 leading-relaxed">
                Hiệu suất nhanh chóng với cam kết thời gian hoạt động 99.9%
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Dịch vụ của chúng tôi
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Cung cấp đầy đủ các dịch vụ y tế bạn cần
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Link
              to="/doctors"
              className="group bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-8 hover:shadow-xl transition-all transform hover:-translate-y-2"
            >
              <div className="bg-blue-600 w-16 h-16 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Stethoscope className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Đặt lịch khám bệnh</h3>
              <p className="text-gray-600 leading-relaxed">
                Chọn bác sĩ phù hợp và đặt lịch hẹn khám nhanh chóng, tiện lợi
              </p>
            </Link>

            <Link
              to="/products?type=health"
              className="group bg-gradient-to-br from-pink-50 to-pink-100 rounded-2xl p-8 hover:shadow-xl transition-all transform hover:-translate-y-2"
            >
              <div className="bg-pink-600 w-16 h-16 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Heart className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Gói khám sức khỏe</h3>
              <p className="text-gray-600 leading-relaxed">
                Nhiều gói khám sức khỏe tổng quát phù hợp với mọi nhu cầu
              </p>
            </Link>

            <Link
              to="/products?type=lab"
              className="group bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-8 hover:shadow-xl transition-all transform hover:-translate-y-2"
            >
              <div className="bg-green-600 w-16 h-16 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <FlaskConical className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Đặt lịch xét nghiệm</h3>
              <p className="text-gray-600 leading-relaxed">
                Dịch vụ xét nghiệm đa dạng với kết quả chính xác, nhanh chóng
              </p>
            </Link>
          </div>
        </div>
      </section>

      {/* Doctors Sidebar Section */}
      <section className="py-20 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Đội ngũ bác sĩ của chúng tôi
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Những bác sĩ giàu kinh nghiệm, tận tâm với nghề
            </p>
          </div>

          {loadingDoctors ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : doctors.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <User className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <p>Chưa có bác sĩ nào</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {doctors.map((doctor) => (
                <Link
                  key={doctor.id}
                  to={`/doctors/${doctor.id}/schedule`}
                  className="group bg-white rounded-xl shadow-md hover:shadow-xl transition-all transform hover:-translate-y-1 overflow-hidden border border-gray-100"
                >
                  <div className="relative">
                    <div className="aspect-square bg-gradient-to-br from-blue-500 to-indigo-600 overflow-hidden">
                      <img
                        src={getAvatarUrl(doctor)}
                        alt={doctor.Profile?.full_name || 'Bác sĩ'}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        onError={(e) => {
                          e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.Profile?.full_name || 'Doctor')}&background=random&size=200`
                        }}
                      />
                    </div>
                    <div className="absolute top-2 right-2">
                      <div className="bg-white/90 backdrop-blur-sm rounded-full px-2 py-0.5 flex items-center gap-0.5 shadow-md">
                        <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                        <span className="text-[10px] font-bold text-gray-700">5.0</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="mb-2">
                      <h3 className="text-sm font-bold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors line-clamp-1">
                        {doctor.Profile?.full_name || 'Bác sĩ'}
                      </h3>
                      {doctor.Specialty && (
                        <p className="text-xs text-gray-600 flex items-center gap-1 line-clamp-1">
                          <Award className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">{doctor.Specialty.name}</span>
                        </p>
                      )}
                    </div>
                    {doctor.Department && (
                      <p className="text-xs text-gray-500 flex items-center gap-1 mb-2 line-clamp-1">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{doctor.Department.name}</span>
                      </p>
                    )}
                    <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                      <span className="text-[10px] font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                        Có lịch
                      </span>
                      <span className="text-xs font-semibold text-blue-600 group-hover:text-blue-700">
                        →
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {doctors.length > 0 && (
            <div className="text-center mt-12">
              <Link
                to="/doctors"
                className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-4 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl"
              >
                <Users className="w-5 h-5" />
                Xem tất cả bác sĩ
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Sẵn sàng chăm sóc sức khỏe của bạn?
          </h2>
          <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
            Tham gia cùng hàng nghìn người dùng đã tin tưởng Medbooking
          </p>
          {!user && (
            <Link
              to="/register"
              className="bg-white text-blue-600 px-8 py-4 rounded-lg font-semibold hover:bg-gray-100 transition-all transform hover:scale-105 shadow-xl inline-block"
            >
              Đăng ký ngay
            </Link>
          )}
        </div>
      </section>

      {/* Custom animations */}
      <style>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fade-in 1s ease-out;
        }
      `}</style>
    </div>
  )
}

export default Home
