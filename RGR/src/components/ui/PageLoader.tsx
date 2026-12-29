import { t } from '../../lib/translations'

export default function PageLoader() {
  return (
    <div className="fixed inset-0 bg-[#111111] flex items-center justify-center z-50">
      <div className="text-center">
        <div className="relative w-16 h-16 mx-auto mb-4">
          <div className="absolute inset-0 rounded-full border-4 border-[#2A2A2A]" />
          <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-[#F5B82E] animate-spin" />
        </div>
        <p className="text-[#747474] text-sm">{t.common.loading}</p>
      </div>
    </div>
  )
}
