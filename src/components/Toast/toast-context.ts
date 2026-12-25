import { createContext, useContext } from 'react'
import type { ToastNotice } from './Toast'

interface ToastApi { readonly notify: (notice: ToastNotice) => void }
export const ToastContext = createContext<ToastApi | null>(null)
export function useToast() { return useContext(ToastContext) }
