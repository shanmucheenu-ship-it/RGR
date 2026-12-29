import { createContext, useContext, useState, ReactNode, useCallback } from 'react'
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react'

type ToastType = 'success' | 'error' | 'warning' | 'info'

interface ToastItem {
  id: number
  type: ToastType
  message: string
}

interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const toast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Date.now() + Math.random()
    setItems(prev => [...prev, { id, type, message }])
    window.setTimeout(() => {
      setItems(prev => prev.filter(i => i.id !== id))
    }, 4500)
  }, [])

  const remove = (id: number) => setItems(prev => prev.filter(i => i.id !== id))

  const icons: Record<ToastType, ReactNode> = {
    success: <CheckCircle2 className="w-4 h-4 text-[#22C55E] shrink-0" />,
    error: <XCircle className="w-4 h-4 text-[#EF4444] shrink-0" />,
    warning: <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" />,
    info: <Info className="w-4 h-4 text-[#3B82F6] shrink-0" />,
  }

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[200] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {items.map(item => (
          <div
            key={item.id}
            role="status"
            className="pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl bg-[#18181B]/95 backdrop-blur-md border border-white/10 shadow-2xl text-sm text-[#FAFAFA]"
          >
            {icons[item.type]}
            <span className="flex-1 leading-snug">{item.message}</span>
            <button
              type="button"
              onClick={() => remove(item.id)}
              className="text-[#A1A1AA] hover:text-white cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
