import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, AlertCircle } from 'lucide-react'
import Logo from '../../components/ui/Logo'
import axios from 'axios'

export default function AdminLoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await axios.post('/api/admin/auth/login', { email, password }, { withCredentials: true })
      navigate('/admin')
    } catch (err: unknown) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || 'Invalid credentials'
          : 'Network error. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#111111] flex items-center justify-center px-4">
      {/* Background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0A0A0A] via-[#111111] to-[#1C1C1C]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#F5B82E]/3 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Card */}
        <div className="bg-[#1C1C1C] border border-[#2A2A2A] rounded-2xl p-8">
          {/* Logo */}
          <div className="flex justify-center mb-8">
            <Logo size="md" />
          </div>

          <h1 className="text-white text-2xl font-bold text-center mb-1" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Admin Login
          </h1>
          <p className="text-[#747474] text-sm text-center mb-8">
            RGR Camera Rental Management
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-[#747474] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4A4A4A]" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="admin@rgrcamerarental.com"
                  required
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-lg pl-10 pr-4 py-3 text-white placeholder-[#4A4A4A] text-sm focus:outline-none focus:border-[#F5B82E] focus:ring-1 focus:ring-[#F5B82E]/20 transition-colors"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-[#747474] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4A4A4A]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-lg pl-10 pr-10 py-3 text-white placeholder-[#4A4A4A] text-sm focus:outline-none focus:border-[#F5B82E] focus:ring-1 focus:ring-[#F5B82E]/20 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#4A4A4A] hover:text-[#747474] transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 bg-[#D64545]/10 border border-[#D64545]/30 rounded-lg px-3 py-2.5">
                <AlertCircle size={14} className="text-[#D64545] flex-shrink-0" />
                <p className="text-[#D64545] text-sm">{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#F5B82E] text-[#111111] py-3 rounded-xl font-bold hover:bg-[#E0A820] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-[#111111]/30 border-t-[#111111] rounded-full animate-spin" />
              ) : (
                <Lock size={16} />
              )}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="text-center text-[#4A4A4A] text-xs mt-6">
            This portal is for authorised RGR staff only.
          </p>
        </div>

        <p className="text-center text-[#3A3A3A] text-xs mt-4">
          RGR Camera Rental Admin Portal
        </p>
      </div>
    </div>
  )
}
