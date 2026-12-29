import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-[#09090B] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl bg-[#111113] border border-[#EF4444]/30 p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#EF4444]/15 text-[#EF4444] flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-[#FAFAFA]">Owner Access Required</h1>
        <p className="text-sm text-[#A1A1AA] mt-2">
          Your current Staff role does not have permission to view this section. Contact the business Owner if you need access.
        </p>
        <Link
          to="/bookings"
          className="inline-block mt-6 px-5 py-2.5 rounded-xl bg-[#F5B82E] text-[#09090B] text-sm font-semibold"
        >
          Back to Bookings
        </Link>
      </div>
    </div>
  )
}
