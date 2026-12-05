import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, X, XCircle } from 'lucide-react'

const ToastContext = createContext(() => {})

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => setToast(null), 4200)
  }, [])
  return <ToastContext.Provider value={notify}>{children}{toast && <div role="status" className={`toast ${toast.type}`}><span>{toast.type === 'success' ? <CheckCircle2 size={19} /> : <XCircle size={19} />}{toast.message}</span><button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={16} /></button></div>}</ToastContext.Provider>
}

export const useToast = () => useContext(ToastContext)
