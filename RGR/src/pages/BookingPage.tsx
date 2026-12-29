import { useState, useMemo } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import {
  Aperture, Calendar, Clock, User, Phone, Check, CheckCircle2,
  Shield, Sparkles, AlertCircle, ArrowRight, ArrowLeft, MessageCircle, MapPin, Camera
} from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import { CAMERAS, LENS_OPTIONS, ADDITIONAL_ITEMS } from '../lib/data'
import { cn, getWhatsAppLink } from '../lib/utils'
import axios from 'axios'

const TODAY = new Date().toISOString().split('T')[0]
const TOMORROW = new Date(Date.now() + 86400000).toISOString().split('T')[0]

const STEP_CONFIG = [
  { step: 1, title: 'Camera', subtitle: 'Choose Body', icon: Camera },
  { step: 2, title: 'Lens', subtitle: 'Select Lens', icon: Aperture },
  { step: 3, title: 'Schedule', subtitle: 'Rental Dates', icon: Calendar },
  { step: 4, title: 'Accessories', subtitle: 'Optional Gear', icon: Sparkles },
  { step: 5, title: 'Contact', subtitle: 'Your Details', icon: User },
  { step: 6, title: 'Summary', subtitle: 'Review & Confirm', icon: CheckCircle2 },
]

export default function BookingPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselectedCamera = searchParams.get('camera') || 'canon-200d-mark2'

  // Multi-step state: 1 to 6
  const [currentStep, setCurrentStep] = useState<number>(1)
  const [maxVisitedStep, setMaxVisitedStep] = useState<number>(1)

  // Booking Form State
  const [cameraId, setCameraId] = useState<string>(preselectedCamera)
  const [lensId, setLensId] = useState<string>('lens-18-55-stm')
  const [bookingDate, setBookingDate] = useState<string>(TODAY)
  const [bookingTime, setBookingTime] = useState<string>('09:00')
  const [returnDate, setReturnDate] = useState<string>(TOMORROW)
  const [returnTime, setReturnTime] = useState<string>('18:00')
  const [extraBattery, setExtraBattery] = useState<boolean>(false)
  const [selectedExtras, setSelectedExtras] = useState<string[]>([])
  const [customerName, setCustomerName] = useState<string>('')
  const [mobileNumber, setMobileNumber] = useState<string>('')
  const [customerEmail, setCustomerEmail] = useState<string>('')
  const [customerAddress, setCustomerAddress] = useState<string>('')
  const [idConfirmed, setIdConfirmed] = useState<boolean>(true)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Selected gear lookups
  const selectedCamera = CAMERAS.find(c => c.id === cameraId) || CAMERAS[0]

  // Filter compatible lenses for selected camera
  const compatibleLenses = useMemo(() => {
    return LENS_OPTIONS.filter(l => (l.compatibleCameras as readonly string[]).includes(cameraId))
  }, [cameraId])

  // Automatically select a valid lens if camera changes and current lens isn't compatible
  const activeLens = useMemo(() => {
    const found = compatibleLenses.find(l => l.id === lensId)
    if (found) return found
    return compatibleLenses[0] || LENS_OPTIONS[0]
  }, [compatibleLenses, lensId])

  // Calculate rental duration in days
  const rentalDays = useMemo(() => {
    if (!bookingDate || !returnDate) return 1
    const start = new Date(bookingDate)
    const end = new Date(returnDate)
    const diffTime = end.getTime() - start.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays > 0 ? diffDays : 1
  }, [bookingDate, returnDate])

  // Price calculations
  const cameraPriceTotal = (selectedCamera.pricePerDay || 0) * rentalDays
  const lensPriceTotal = (activeLens.pricePerDay || 0) * rentalDays
  const extrasPriceTotal = selectedExtras.reduce((sum, extraId) => {
    const item = ADDITIONAL_ITEMS.find(a => a.id === extraId)
    return sum + (item?.price || 0) * rentalDays
  }, 0)
  const batteryPriceTotal = extraBattery ? 50 * rentalDays : 0
  const grandTotal = cameraPriceTotal + lensPriceTotal + extrasPriceTotal + batteryPriceTotal

  const toggleExtra = (id: string) => {
    setSelectedExtras(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }

  // Next Step validation & transition
  const handleNext = () => {
    setError(null)
    if (currentStep === 1) {
      if (!cameraId) {
        setError('Please select a camera body to proceed')
        return
      }
      setCurrentStep(2)
      setMaxVisitedStep(prev => Math.max(prev, 2))
    } else if (currentStep === 2) {
      if (!lensId) {
        setError('Please select a lens to proceed')
        return
      }
      setCurrentStep(3)
      setMaxVisitedStep(prev => Math.max(prev, 3))
    } else if (currentStep === 3) {
      if (!bookingDate) {
        setError('Please choose a pickup date')
        return
      }
      if (!returnDate) {
        setError('Please choose a return date')
        return
      }
      if (new Date(returnDate) < new Date(bookingDate)) {
        setError('Return date cannot be earlier than pickup date')
        return
      }
      setCurrentStep(4)
      setMaxVisitedStep(prev => Math.max(prev, 4))
    } else if (currentStep === 4) {
      setCurrentStep(5)
      setMaxVisitedStep(prev => Math.max(prev, 5))
    } else if (currentStep === 5) {
      if (!customerName.trim()) {
        setError('Please enter your full name')
        return
      }
      const cleanMobile = mobileNumber.replace(/\D/g, '')
      if (!cleanMobile || cleanMobile.length !== 10 || !/^[6-9]/.test(cleanMobile)) {
        setError('Please enter a valid 10-digit WhatsApp/mobile number')
        return
      }
      setCurrentStep(6)
      setMaxVisitedStep(prev => Math.max(prev, 6))
    }
    window.scrollTo({ top: 120, behavior: 'smooth' })
  }

  const handlePrev = () => {
    setError(null)
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1)
      window.scrollTo({ top: 120, behavior: 'smooth' })
    }
  }

  const goToStep = (targetStep: number) => {
    if (targetStep <= maxVisitedStep) {
      setError(null)
      setCurrentStep(targetStep)
      window.scrollTo({ top: 120, behavior: 'smooth' })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!customerName.trim()) {
      setError('Please enter your full name')
      setCurrentStep(5)
      return
    }
    if (!mobileNumber.trim() || !/^[6-9]\d{9}$/.test(mobileNumber.replace(/\D/g, ''))) {
      setError('Please enter a valid 10-digit mobile number')
      setCurrentStep(5)
      return
    }
    if (!bookingDate || !returnDate) {
      setError('Please complete your rental schedule')
      setCurrentStep(3)
      return
    }
    if (new Date(returnDate) < new Date(bookingDate)) {
      setError('Return date cannot be earlier than pickup date')
      setCurrentStep(3)
      return
    }

    setSubmitting(true)
    try {
      const res = await axios.post('/api/bookings', {
        customerName: customerName.trim(),
        mobileNumber1: mobileNumber.replace(/\D/g, ''),
        customerEmail: customerEmail.trim() || undefined,
        address: customerAddress.trim() || undefined,
        cameraId: selectedCamera.id,
        lensId: activeLens.id,
        bookingDate,
        bookingTime,
        returnDate,
        returnTime,
        additionalItems: selectedExtras.map(id => {
          const item = ADDITIONAL_ITEMS.find(a => a.id === id)
          return item?.label || id
        }),
        extraBattery: extraBattery ? 'yes' : 'no',
        idProofConfirm: 'confirmed',
        hasReadTerms: 'yes',
        screenshotConfirm: 'yes',
        joinWhatsapp: 'yes',
      })

      navigate(`/booking/${res.data.reference}`)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit booking. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0F0F0F] text-white">
      <Navbar />

      <main className="pt-28 pb-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="reveal-up mb-6 text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F5B82E]/10 text-[#F5B82E] border border-[#F5B82E]/20 mb-3">
              <Sparkles size={12} /> Step-by-Step Reservation
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Reserve Your Camera Gear
            </h1>
            <p className="text-[#888888] text-sm sm:text-base mt-1.5">
              Complete each quick step below to lock in your equipment with instant WhatsApp confirmation.
            </p>
          </div>

          {/* Stepper Progress Bar */}
          <div className="mb-6">
            {/* Desktop 6-Step Stepper */}
            <div className="hidden md:grid grid-cols-6 gap-2.5">
              {STEP_CONFIG.map(({ step, title, subtitle, icon: Icon }) => {
                const isCurrent = currentStep === step
                const isCompleted = step < currentStep || (step <= maxVisitedStep && step !== currentStep)
                const isClickable = step <= maxVisitedStep

                return (
                  <button
                    type="button"
                    key={step}
                    id={`step-tab-${step}`}
                    onClick={() => isClickable && goToStep(step)}
                    disabled={!isClickable}
                    className={cn(
                      'p-3 rounded-xl border text-left transition-all relative flex flex-col justify-between group',
                      isCurrent
                        ? 'bg-[#1C1A14] border-[#F5B82E] shadow-lg shadow-[#F5B82E]/10 ring-1 ring-[#F5B82E]'
                        : isCompleted
                        ? 'bg-[#141414] border-[#2A2A2A] hover:border-[#F5B82E]/40 cursor-pointer'
                        : 'bg-[#111111] border-[#202020] opacity-50 cursor-not-allowed'
                    )}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={cn(
                        'w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold transition-colors',
                        isCurrent
                          ? 'bg-[#F5B82E] text-black shadow-sm shadow-[#F5B82E]/30'
                          : isCompleted
                          ? 'bg-[#F5B82E]/20 text-[#F5B82E]'
                          : 'bg-[#222222] text-[#666666]'
                      )}>
                        {isCompleted ? <Check size={13} strokeWidth={3} /> : step}
                      </span>
                      <Icon size={14} className={isCurrent ? 'text-[#F5B82E]' : isCompleted ? 'text-[#AAAAAA]' : 'text-[#555555]'} />
                    </div>
                    <div>
                      <div className={cn(
                        'text-xs font-bold truncate',
                        isCurrent ? 'text-white' : isCompleted ? 'text-[#E0E0E0]' : 'text-[#666666]'
                      )}>
                        {title}
                      </div>
                      <div className="text-[10px] text-[#777777] truncate">
                        {subtitle}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Mobile Compact Progress Stepper */}
            <div className="md:hidden bg-[#161616] border border-[#242424] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#F5B82E] uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-[#F5B82E] text-black flex items-center justify-center text-[11px] font-black">
                    {currentStep}
                  </span>
                  Step {currentStep} of 6: {STEP_CONFIG[currentStep - 1]?.title}
                </span>
                <span className="text-xs font-mono font-bold text-[#888888]">
                  {Math.round((currentStep / 6) * 100)}%
                </span>
              </div>
              <div className="w-full h-2 bg-[#222222] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#E5A820] to-[#F5B82E] transition-all duration-300 rounded-full"
                  style={{ width: `${(currentStep / 6) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Quick Selection Status Strip (Steps 1 to 5) */}
          {currentStep < 6 && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 mb-6 rounded-xl bg-[#141414] border border-[#242424] text-xs">
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="flex items-center gap-1.5 text-[#F5B82E] font-bold">
                  <Camera size={13} />
                  <span>{selectedCamera.name}</span>
                </div>
                <span className="text-[#444444]">•</span>
                <span className="text-[#AAAAAA]">{activeLens.label}</span>
                {bookingDate && returnDate && (
                  <>
                    <span className="text-[#444444]">•</span>
                    <span className="text-[#AAAAAA] font-mono">{rentalDays} {rentalDays === 1 ? 'day' : 'days'}</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 font-mono">
                <span className="text-[#777777]">Current Total:</span>
                <span className="font-extrabold text-[#F5B82E] text-sm">₹{grandTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>
          )}

          {/* Validation Error Banner */}
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-500/40 text-red-300 text-sm flex items-center gap-2 animate-shake">
              <AlertCircle size={18} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Step Form Container */}
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* ========================================================== */}
            {/* MODULE 1: SELECT CAMERA BODY                               */}
            {/* ========================================================== */}
            {currentStep === 1 && (
              <section className="bg-[#161616] border border-[#242424] rounded-2xl p-6 sm:p-7 shadow-xl">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#F5B82E]/10 text-[#F5B82E] flex items-center justify-center font-bold text-sm">
                      1
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white">Select Camera Body</h2>
                      <p className="text-xs text-[#777777]">Choose your preferred DSLR or mirrorless body</p>
                    </div>
                  </div>
                  <Link to="/cameras" className="text-xs text-[#F5B82E] hover:underline flex items-center gap-1">
                    Compare Specs <ArrowRight size={12} />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-8">
                  {CAMERAS.map(cam => {
                    const isSelected = cam.id === cameraId
                    return (
                      <div
                        key={cam.id}
                        id={`camera-card-${cam.id}`}
                        onClick={() => {
                          setCameraId(cam.id)
                          const comps = LENS_OPTIONS.filter(l => (l.compatibleCameras as readonly string[]).includes(cam.id))
                          if (comps.length > 0) setLensId(comps[0].id)
                        }}
                        className={cn(
                          'p-4 rounded-xl border cursor-pointer transition-all relative flex flex-col justify-between',
                          isSelected
                            ? 'bg-[#1E1E1E] border-[#F5B82E] ring-1 ring-[#F5B82E] shadow-lg shadow-[#F5B82E]/10'
                            : 'bg-[#141414] border-[#262626] hover:border-[#383838]'
                        )}
                      >
                        <div>
                          <div className="flex gap-3 items-center mb-2">
                            {'image' in cam && cam.image ? (
                              <div className="w-14 h-14 rounded-lg bg-white p-1 flex-shrink-0 flex items-center justify-center border border-white/20 shadow-sm overflow-hidden">
                                <img src={cam.image} alt={cam.name} className="w-full h-full object-contain" />
                              </div>
                            ) : null}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-1 mb-1">
                                <span className="font-bold text-white text-sm leading-snug">{cam.name}</span>
                                {(cam as any).badge && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#F5B82E]/20 text-[#F5B82E] uppercase tracking-wider shrink-0">
                                    {(cam as any).badge}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#888888] line-clamp-2">{cam.description}</p>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[#222222]">
                          <span className="text-sm font-bold text-[#F5B82E] font-mono">
                            {cam.pricePerDay > 0 ? `₹${cam.pricePerDay}/day` : 'Custom Quote'}
                          </span>
                          <span className={cn(
                            'w-5 h-5 rounded-[4px] border-2 flex items-center justify-center transition-all',
                            isSelected
                              ? 'bg-[#F5B82E] border-[#F5B82E] text-black shadow-sm shadow-[#F5B82E]/30'
                              : 'border-[#444444] bg-[#1a1a1a]'
                          )}>
                            {isSelected && <Check size={13} strokeWidth={3.5} />}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Step 1 Actions */}
                <div className="flex items-center justify-between pt-5 border-t border-[#222222]">
                  <div className="text-xs text-[#777777]">
                    Selected: <strong className="text-white">{selectedCamera.name}</strong>
                  </div>
                  <button
                    type="button"
                    id="step1-next-btn"
                    onClick={handleNext}
                    className="px-6 py-3 rounded-xl bg-[#F5B82E] hover:bg-[#E5A820] text-black font-extrabold text-sm flex items-center gap-2 shadow-lg shadow-[#F5B82E]/20 transition-all cursor-pointer"
                  >
                    <span>Next: Select Lens</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </section>
            )}

            {/* ========================================================== */}
            {/* MODULE 2: SELECT LENS                                      */}
            {/* ========================================================== */}
            {currentStep === 2 && (
              <section className="bg-[#161616] border border-[#242424] rounded-2xl p-6 sm:p-7 shadow-xl">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-9 h-9 rounded-xl bg-[#F5B82E]/10 text-[#F5B82E] flex items-center justify-center font-bold text-sm">
                    2
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Select Lens</h2>
                    <p className="text-xs text-[#777777]">Filtered for {selectedCamera.name}</p>
                  </div>
                </div>

                <div className="space-y-2.5 mb-8">
                  {compatibleLenses.map(lens => {
                    const isSelected = lens.id === activeLens.id
                    const isIncluded = lens.pricePerDay === 0

                    return (
                      <div
                        key={lens.id}
                        id={`lens-card-${lens.id}`}
                        onClick={() => {
                          if (lens.pricePerDay > 0 && isSelected) {
                            const def = compatibleLenses.find(l => l.pricePerDay === 0) || compatibleLenses[0]
                            setLensId(def.id)
                          } else {
                            setLensId(lens.id)
                          }
                        }}
                        className={cn(
                          'p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-4',
                          isSelected
                            ? 'bg-[#1E1E1E] border-[#F5B82E] ring-1 ring-[#F5B82E]'
                            : 'bg-[#141414] border-[#262626] hover:border-[#383838]'
                        )}
                      >
                        <div className="flex items-center gap-3.5">
                          <Aperture size={20} className={isSelected ? 'text-[#F5B82E]' : 'text-[#666666]'} />
                          <div>
                            <div className="text-sm font-semibold text-white">{lens.label}</div>
                            <div className="text-xs text-[#777777]">{lens.description}</div>
                          </div>
                        </div>
                        <div className="text-right flex items-center gap-3 flex-shrink-0">
                          {isIncluded ? (
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-[#F5B82E]/10 text-[#F5B82E] border border-[#F5B82E]/25 font-mono">
                              Included
                            </span>
                          ) : (
                            <>
                              <span className="text-xs font-mono font-bold text-[#F5B82E]">
                                +₹{lens.pricePerDay}/day
                              </span>
                              <span className={cn(
                                'w-5 h-5 rounded-[4px] border-2 flex items-center justify-center transition-all',
                                isSelected
                                  ? 'bg-[#F5B82E] border-[#F5B82E] text-black shadow-sm shadow-[#F5B82E]/30'
                                  : 'border-[#444444] bg-[#1a1a1a] hover:border-[#666666]'
                              )}>
                                {isSelected && <Check size={13} strokeWidth={3.5} />}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Step 2 Actions */}
                <div className="flex items-center justify-between pt-5 border-t border-[#222222]">
                  <button
                    type="button"
                    id="step2-prev-btn"
                    onClick={handlePrev}
                    className="px-5 py-2.5 rounded-xl border border-[#333333] hover:border-[#555555] text-[#AAAAAA] hover:text-white text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <ArrowLeft size={16} />
                    <span>Back to Camera</span>
                  </button>
                  <button
                    type="button"
                    id="step2-next-btn"
                    onClick={handleNext}
                    className="px-6 py-3 rounded-xl bg-[#F5B82E] hover:bg-[#E5A820] text-black font-extrabold text-sm flex items-center gap-2 shadow-lg shadow-[#F5B82E]/20 transition-all cursor-pointer"
                  >
                    <span>Next: Rental Schedule</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </section>
            )}

            {/* ========================================================== */}
            {/* MODULE 3: RENTAL SCHEDULE                                  */}
            {/* ========================================================== */}
            {currentStep === 3 && (
              <section className="bg-[#161616] border border-[#242424] rounded-2xl p-6 sm:p-7 shadow-xl">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#F5B82E]/10 text-[#F5B82E] flex items-center justify-center font-bold text-sm">
                      3
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white">Rental Schedule</h2>
                      <p className="text-xs text-[#777777]">Choose pickup and return dates in Coimbatore</p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#202020] border border-[#333333] text-xs font-semibold text-[#E0E0E0]">
                    {rentalDays} {rentalDays === 1 ? 'Day Rental' : 'Days Rental'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
                  {/* Pickup */}
                  <div className="p-5 rounded-xl bg-[#141414] border border-[#262626] space-y-3.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#F5B82E] uppercase tracking-wider">
                      <Calendar size={14} /> Pickup Schedule
                    </div>
                    <div>
                      <label className="text-xs text-[#888888] block mb-1.5 font-medium">Pickup Date *</label>
                      <input
                        type="date"
                        id="input-pickup-date"
                        required
                        min={TODAY}
                        value={bookingDate}
                        onChange={e => {
                          setBookingDate(e.target.value)
                          if (!returnDate || new Date(returnDate) < new Date(e.target.value)) {
                            setReturnDate(e.target.value)
                          }
                        }}
                        className="w-full bg-[#1C1C1C] border border-[#2A2A2A] rounded-lg px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#F5B82E]"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-[#888888] block mb-1.5 font-medium">Pickup Time</label>
                      <select
                        id="input-pickup-time"
                        value={bookingTime}
                        onChange={e => setBookingTime(e.target.value)}
                        className="w-full bg-[#1C1C1C] border border-[#2A2A2A] rounded-lg px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#F5B82E]"
                      >
                        {['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '16:00', '18:00', '20:00'].map(t => (
                          <option key={t} value={t}>{t} AM/PM</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Return */}
                  <div className="p-5 rounded-xl bg-[#141414] border border-[#262626] space-y-3.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#F5B82E] uppercase tracking-wider">
                      <Clock size={14} /> Return Schedule
                    </div>
                    <div>
                      <label className="text-xs text-[#888888] block mb-1.5 font-medium">Return Date *</label>
                      <input
                        type="date"
                        id="input-return-date"
                        required
                        min={bookingDate || TODAY}
                        value={returnDate}
                        onChange={e => setReturnDate(e.target.value)}
                        className="w-full bg-[#1C1C1C] border border-[#2A2A2A] rounded-lg px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#F5B82E]"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-[#888888] block mb-1.5 font-medium">Return Time</label>
                      <select
                        id="input-return-time"
                        value={returnTime}
                        onChange={e => setReturnTime(e.target.value)}
                        className="w-full bg-[#1C1C1C] border border-[#2A2A2A] rounded-lg px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#F5B82E]"
                      >
                        {['09:00', '11:00', '13:00', '15:00', '17:00', '18:00', '19:00', '20:00', '21:00'].map(t => (
                          <option key={t} value={t}>{t} AM/PM</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Step 3 Actions */}
                <div className="flex items-center justify-between pt-5 border-t border-[#222222]">
                  <button
                    type="button"
                    id="step3-prev-btn"
                    onClick={handlePrev}
                    className="px-5 py-2.5 rounded-xl border border-[#333333] hover:border-[#555555] text-[#AAAAAA] hover:text-white text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <ArrowLeft size={16} />
                    <span>Back to Lens</span>
                  </button>
                  <button
                    type="button"
                    id="step3-next-btn"
                    onClick={handleNext}
                    className="px-6 py-3 rounded-xl bg-[#F5B82E] hover:bg-[#E5A820] text-black font-extrabold text-sm flex items-center gap-2 shadow-lg shadow-[#F5B82E]/20 transition-all cursor-pointer"
                  >
                    <span>Next: Add-on Accessories</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </section>
            )}

            {/* ========================================================== */}
            {/* MODULE 4: ADD-ON ACCESSORIES                               */}
            {/* ========================================================== */}
            {currentStep === 4 && (
              <section className="bg-[#161616] border border-[#242424] rounded-2xl p-6 sm:p-7 shadow-xl">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-9 h-9 rounded-xl bg-[#F5B82E]/10 text-[#F5B82E] flex items-center justify-center font-bold text-sm">
                    4
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Add-on Accessories (Optional)</h2>
                    <p className="text-xs text-[#777777]">Enhance your shoot with professional accessories, or proceed directly</p>
                  </div>
                </div>

                {/* Extra Battery Toggle */}
                <div
                  id="extra-battery-card"
                  onClick={() => setExtraBattery(!extraBattery)}
                  className={cn(
                    'p-4 rounded-xl border mb-4 cursor-pointer transition-all flex items-center justify-between',
                    extraBattery ? 'bg-[#1E1E1E] border-[#F5B82E] ring-1 ring-[#F5B82E]' : 'bg-[#141414] border-[#262626] hover:border-[#383838]'
                  )}
                >
                  <div>
                    <div className="font-semibold text-sm text-white">Extra Backup Battery</div>
                    <div className="text-xs text-[#888888]">Recommended for full-day outdoor shoots and weddings</div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-xs font-mono font-bold text-[#F5B82E]">+₹50/day</span>
                    <span className={cn(
                      'w-5 h-5 rounded-[4px] border-2 flex items-center justify-center transition-all',
                      extraBattery
                        ? 'bg-[#F5B82E] border-[#F5B82E] text-black shadow-sm shadow-[#F5B82E]/30'
                        : 'border-[#444444] bg-[#1a1a1a] hover:border-[#666666]'
                    )}>
                      {extraBattery && <Check size={13} strokeWidth={3.5} />}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
                  {ADDITIONAL_ITEMS.map(item => {
                    const isSelected = selectedExtras.includes(item.id)
                    return (
                      <div
                        key={item.id}
                        id={`accessory-card-${item.id}`}
                        onClick={() => toggleExtra(item.id)}
                        className={cn(
                          'p-3.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between',
                          isSelected
                            ? 'bg-[#1E1E1E] border-[#F5B82E] ring-1 ring-[#F5B82E]'
                            : 'bg-[#141414] border-[#262626] hover:border-[#333333]'
                        )}
                      >
                        <div>
                          <div className="text-sm font-semibold text-white">{item.label}</div>
                          <div className="text-[11px] text-[#777777]">{item.description}</div>
                        </div>
                        <div className="flex items-center gap-2.5 ml-2 flex-shrink-0">
                          <span className="text-xs font-mono font-bold text-[#F5B82E]">
                            +₹{item.price}/day
                          </span>
                          <span className={cn(
                            'w-5 h-5 rounded-[4px] border-2 flex items-center justify-center transition-all',
                            isSelected
                              ? 'bg-[#F5B82E] border-[#F5B82E] text-black shadow-sm shadow-[#F5B82E]/30'
                              : 'border-[#444444] bg-[#1a1a1a] hover:border-[#666666]'
                          )}>
                            {isSelected && <Check size={13} strokeWidth={3.5} />}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Step 4 Actions */}
                <div className="flex items-center justify-between pt-5 border-t border-[#222222]">
                  <button
                    type="button"
                    id="step4-prev-btn"
                    onClick={handlePrev}
                    className="px-5 py-2.5 rounded-xl border border-[#333333] hover:border-[#555555] text-[#AAAAAA] hover:text-white text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <ArrowLeft size={16} />
                    <span>Back to Schedule</span>
                  </button>
                  <button
                    type="button"
                    id="step4-next-btn"
                    onClick={handleNext}
                    className="px-6 py-3 rounded-xl bg-[#F5B82E] hover:bg-[#E5A820] text-black font-extrabold text-sm flex items-center gap-2 shadow-lg shadow-[#F5B82E]/20 transition-all cursor-pointer"
                  >
                    <span>{selectedExtras.length > 0 || extraBattery ? 'Next: Contact Details' : 'Skip & Continue'}</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </section>
            )}

            {/* ========================================================== */}
            {/* MODULE 5: YOUR CONTACT DETAILS                             */}
            {/* ========================================================== */}
            {currentStep === 5 && (
              <section className="bg-[#161616] border border-[#242424] rounded-2xl p-6 sm:p-7 shadow-xl">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-9 h-9 rounded-xl bg-[#F5B82E]/10 text-[#F5B82E] flex items-center justify-center font-bold text-sm">
                    5
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Your Contact Details</h2>
                    <p className="text-xs text-[#777777]">We will send your instant booking confirmation code via WhatsApp</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="text-xs text-[#888888] block mb-1.5 font-medium">Your Full Name *</label>
                    <div className="relative">
                      <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#555555]" />
                      <input
                        type="text"
                        id="input-customer-name"
                        required
                        placeholder="e.g. Arun Kumar"
                        value={customerName}
                        onChange={e => setCustomerName(e.target.value)}
                        className="w-full bg-[#141414] border border-[#2A2A2A] rounded-xl pl-10 pr-3.5 py-3 text-white text-sm focus:outline-none focus:border-[#F5B82E]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-[#888888] block mb-1.5 font-medium">WhatsApp / Mobile Number *</label>
                    <div className="relative">
                      <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#555555]" />
                      <input
                        type="tel"
                        id="input-customer-phone"
                        required
                        placeholder="10-digit mobile number"
                        value={mobileNumber}
                        onChange={e => setMobileNumber(e.target.value)}
                        className="w-full bg-[#141414] border border-[#2A2A2A] rounded-xl pl-10 pr-3.5 py-3 text-white text-sm focus:outline-none focus:border-[#F5B82E]"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                  <div>
                    <label className="text-xs text-[#888888] block mb-1.5 font-medium">Email Address (Optional)</label>
                    <input
                      type="email"
                      id="input-customer-email"
                      placeholder="name@example.com"
                      value={customerEmail}
                      onChange={e => setCustomerEmail(e.target.value)}
                      className="w-full bg-[#141414] border border-[#2A2A2A] rounded-xl px-3.5 py-3 text-white text-sm focus:outline-none focus:border-[#F5B82E]"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-[#888888] block mb-1.5 font-medium">City / Area</label>
                    <div className="relative">
                      <MapPin size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#555555]" />
                      <input
                        type="text"
                        id="input-customer-address"
                        placeholder="e.g. Gandhipuram, Coimbatore"
                        value={customerAddress}
                        onChange={e => setCustomerAddress(e.target.value)}
                        className="w-full bg-[#141414] border border-[#2A2A2A] rounded-xl pl-10 pr-3.5 py-3 text-white text-sm focus:outline-none focus:border-[#F5B82E]"
                      />
                    </div>
                  </div>
                </div>

                {/* ID Proof Reassurance */}
                <div className="p-4 rounded-xl bg-[#121212] border border-[#262626] flex items-start gap-3 mb-8">
                  <Shield size={18} className="text-[#F5B82E] flex-shrink-0 mt-0.5" />
                  <div className="text-xs text-[#999999] leading-relaxed">
                    <strong className="text-white">Store Verification Policy: </strong>
                    Original government-issued photo ID (Aadhaar, Driving License, or Voter ID) must be shown at equipment pickup.
                  </div>
                </div>

                {/* Step 5 Actions */}
                <div className="flex items-center justify-between pt-5 border-t border-[#222222]">
                  <button
                    type="button"
                    id="step5-prev-btn"
                    onClick={handlePrev}
                    className="px-5 py-2.5 rounded-xl border border-[#333333] hover:border-[#555555] text-[#AAAAAA] hover:text-white text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <ArrowLeft size={16} />
                    <span>Back to Accessories</span>
                  </button>
                  <button
                    type="button"
                    id="step5-next-btn"
                    onClick={handleNext}
                    className="px-6 py-3 rounded-xl bg-[#F5B82E] hover:bg-[#E5A820] text-black font-extrabold text-sm flex items-center gap-2 shadow-lg shadow-[#F5B82E]/20 transition-all cursor-pointer"
                  >
                    <span>Next: Review Rental Summary</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </section>
            )}

            {/* ========================================================== */}
            {/* MODULE 6: RENTAL SUMMARY & FINAL CONFIRMATION              */}
            {/* ========================================================== */}
            {currentStep === 6 && (
              <section className="bg-[#161616] border border-[#242424] rounded-2xl p-6 sm:p-8 shadow-2xl">
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#242424]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F5B82E]/10 text-[#F5B82E] flex items-center justify-center font-bold text-sm">
                      6
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white">Rental Summary & Final Review</h2>
                      <p className="text-xs text-[#777777]">Please review your equipment, schedule, and pricing before booking</p>
                    </div>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <CheckCircle2 size={13} /> Final Step
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
                  {/* Left Column: Review Items */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* Selected Gear Review */}
                    <div className="p-4 rounded-xl bg-[#141414] border border-[#262626]">
                      <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#222222]">
                        <span className="text-xs font-bold text-[#F5B82E] uppercase tracking-wider flex items-center gap-1.5">
                          <Camera size={13} /> Selected Equipment
                        </span>
                        <button
                          type="button"
                          onClick={() => goToStep(1)}
                          className="text-[11px] text-[#888888] hover:text-[#F5B82E] transition-colors"
                        >
                          Change Camera
                        </button>
                      </div>

                      <div className="flex gap-4 items-center">
                        {'image' in selectedCamera && selectedCamera.image ? (
                          <div className="w-20 h-20 rounded-xl bg-white p-1.5 flex items-center justify-center border border-white/20 shrink-0 shadow-sm overflow-hidden">
                            <img src={selectedCamera.image} alt={selectedCamera.name} className="w-full h-full object-contain" />
                          </div>
                        ) : null}
                        <div className="flex-1 min-w-0">
                          <h4 className="text-base font-bold text-white leading-snug">{selectedCamera.name}</h4>
                          <p className="text-xs text-[#888888] mt-0.5">₹{selectedCamera.pricePerDay}/day rental rate</p>
                          <div className="mt-2 text-xs flex items-center gap-2">
                            <span className="text-[#AAAAAA]">Lens:</span>
                            <span className="text-[#F5B82E] font-medium">{activeLens.label}</span>
                            {activeLens.pricePerDay > 0 && (
                              <span className="text-[11px] text-[#777777]">(+₹{activeLens.pricePerDay}/day)</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Schedule Review */}
                    <div className="p-4 rounded-xl bg-[#141414] border border-[#262626]">
                      <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#222222]">
                        <span className="text-xs font-bold text-[#F5B82E] uppercase tracking-wider flex items-center gap-1.5">
                          <Calendar size={13} /> Rental Schedule
                        </span>
                        <button
                          type="button"
                          onClick={() => goToStep(3)}
                          className="text-[11px] text-[#888888] hover:text-[#F5B82E] transition-colors"
                        >
                          Edit Dates
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-2.5 rounded-lg bg-[#191919] border border-[#282828]">
                          <span className="text-[#777777] block text-[11px] mb-1">Pickup</span>
                          <span className="font-bold text-white block">{bookingDate || 'Not selected'}</span>
                          <span className="text-[#888888] text-[11px]">{bookingTime}</span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-[#191919] border border-[#282828]">
                          <span className="text-[#777777] block text-[11px] mb-1">Return</span>
                          <span className="font-bold text-white block">{returnDate || 'Not selected'}</span>
                          <span className="text-[#888888] text-[11px]">{returnTime}</span>
                        </div>
                      </div>
                      <div className="mt-2 text-right">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#202020] text-[#F5B82E] font-bold text-xs">
                          Total: {rentalDays} {rentalDays === 1 ? 'Day' : 'Days'}
                        </span>
                      </div>
                    </div>

                    {/* Add-ons & Customer Details */}
                    <div className="p-4 rounded-xl bg-[#141414] border border-[#262626] text-xs space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-bold text-[#F5B82E] uppercase tracking-wider">
                            Add-ons Selected
                          </span>
                          <button
                            type="button"
                            onClick={() => goToStep(4)}
                            className="text-[11px] text-[#888888] hover:text-[#F5B82E] transition-colors"
                          >
                            Edit
                          </button>
                        </div>
                        {extraBattery || selectedExtras.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {extraBattery && (
                              <span className="px-2 py-0.5 rounded bg-[#202020] text-white border border-[#303030]">
                                Extra Battery (+₹50/day)
                              </span>
                            )}
                            {selectedExtras.map(id => {
                              const item = ADDITIONAL_ITEMS.find(a => a.id === id)
                              return (
                                <span key={id} className="px-2 py-0.5 rounded bg-[#202020] text-white border border-[#303030]">
                                  {item?.label} (+₹{item?.price}/day)
                                </span>
                              )
                            })}
                          </div>
                        ) : (
                          <p className="text-[#777777]">No extra accessories chosen (camera + kit lens only)</p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-[#222222]">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold text-[#F5B82E] uppercase tracking-wider">
                            Contact Person
                          </span>
                          <button
                            type="button"
                            onClick={() => goToStep(5)}
                            className="text-[11px] text-[#888888] hover:text-[#F5B82E] transition-colors"
                          >
                            Edit
                          </button>
                        </div>
                        <p className="text-white font-medium">{customerName}</p>
                        <p className="text-[#888888]">{mobileNumber} {customerEmail ? `• ${customerEmail}` : ''}</p>
                        {customerAddress && <p className="text-[#777777]">{customerAddress}</p>}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Itemized Price & Confirmation */}
                  <div className="lg:col-span-5">
                    <div className="p-5 rounded-xl bg-[#141414] border border-[#262626] space-y-4">
                      <div>
                        <h4 className="text-sm font-bold text-white uppercase tracking-wider">Price Estimate</h4>
                        <p className="text-[11px] text-[#777777]">Pay upon physical pickup at Coimbatore desk</p>
                      </div>

                      <div className="space-y-2 text-xs border-t border-[#222222] pt-3">
                        <div className="flex justify-between text-[#AAAAAA]">
                          <span>Camera ({rentalDays}d × ₹{selectedCamera.pricePerDay})</span>
                          <span>₹{cameraPriceTotal}</span>
                        </div>
                        {lensPriceTotal > 0 && (
                          <div className="flex justify-between text-[#AAAAAA]">
                            <span>Lens Add-on ({rentalDays}d)</span>
                            <span>₹{lensPriceTotal}</span>
                          </div>
                        )}
                        {extrasPriceTotal > 0 && (
                          <div className="flex justify-between text-[#AAAAAA]">
                            <span>Accessories ({rentalDays}d)</span>
                            <span>₹{extrasPriceTotal}</span>
                          </div>
                        )}
                        {batteryPriceTotal > 0 && (
                          <div className="flex justify-between text-[#AAAAAA]">
                            <span>Extra Battery ({rentalDays}d)</span>
                            <span>₹{batteryPriceTotal}</span>
                          </div>
                        )}
                      </div>

                      <div className="border-t border-[#2A2A2A] pt-3 flex justify-between items-baseline">
                        <div>
                          <span className="text-xs text-[#888888] uppercase tracking-wider block font-semibold">Total Amount</span>
                          <span className="text-[10px] text-[#666666]">
                            {rentalDays > 3
                              ? '3 days advance required (3+ days)'
                              : grandTotal > 2000
                                ? '50% advance required (> ₹2,000)'
                                : 'No advance payment*'}
                          </span>
                        </div>
                        <div className="text-2xl font-black text-[#F5B82E] font-mono">
                          ₹{grandTotal.toLocaleString('en-IN')}
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-[#181818] border border-[#2A2A2A] flex items-start gap-2.5 text-xs text-[#888888]">
                        <Shield size={16} className="text-[#F5B82E] shrink-0 mt-0.5" />
                        <span className="text-[11px]">Original ID verification required at store pickup. Gear is 100% sanitized & battery-charged.</span>
                      </div>

                      <label className="flex items-start gap-2.5 text-xs text-[#AAAAAA] cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={idConfirmed}
                          onChange={e => setIdConfirmed(e.target.checked)}
                          className="mt-0.5 accent-[#F5B82E] w-4 h-4 rounded"
                        />
                        <span className="text-[11px] leading-snug">
                          I agree to present my original IDs (Passport: 1, DL: 2, Without DL: 3) and follow{' '}
                          <Link to="/rules" target="_blank" className="text-[#F5B82E] underline hover:text-[#FAD06C]">
                            Terms &amp; Conditions
                          </Link>
                          .
                        </span>
                      </label>

                      {/* Final Submit Button */}
                      <button
                        type="submit"
                        id="btn-confirm-booking"
                        disabled={submitting || !idConfirmed}
                        className="w-full py-4 rounded-xl bg-[#F5B82E] hover:bg-[#E5A820] text-black font-extrabold text-sm flex items-center justify-center gap-2 shadow-xl shadow-[#F5B82E]/20 transition-all disabled:opacity-50 cursor-pointer"
                      >
                        {submitting ? (
                          'Submitting Request...'
                        ) : (
                          <>
                            <span>Confirm Booking Request</span>
                            <ArrowRight size={16} />
                          </>
                        )}
                      </button>

                      {/* WhatsApp Help */}
                      <div className="pt-2 border-t border-[#222222]">
                        <a
                          href={getWhatsAppLink('+918610442279', `Hi RGR Camera Rental, I am looking to book ${selectedCamera.name} for ${rentalDays} days.`)}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-[#25D366] bg-[#25D366]/10 rounded-xl hover:bg-[#25D366]/20 transition-colors"
                        >
                          <MessageCircle size={15} />
                          Questions? Chat on WhatsApp
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Step 6 Back Action */}
                <div className="pt-5 border-t border-[#222222] flex items-center justify-between">
                  <button
                    type="button"
                    id="step6-prev-btn"
                    onClick={handlePrev}
                    className="px-5 py-2.5 rounded-xl border border-[#333333] hover:border-[#555555] text-[#AAAAAA] hover:text-white text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <ArrowLeft size={16} />
                    <span>Back to Contact Details</span>
                  </button>
                  <span className="text-xs text-[#777777]">
                    Ready to confirm your reservation
                  </span>
                </div>
              </section>
            )}

          </form>
        </div>
      </main>

      <Footer />
    </div>
  )
}
