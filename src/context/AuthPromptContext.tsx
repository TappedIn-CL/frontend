import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import AuthModal from '../components/AuthModal'

type AuthView = 'main' | 'sign-in' | 'create-account'

type AuthPromptContextValue = {
  promptSignIn: (view?: AuthView) => void
  closePrompt: () => void
  isOpen: boolean
}

const AuthPromptContext = createContext<AuthPromptContextValue | null>(null)

export function AuthPromptProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<AuthView>('main')

  const promptSignIn = useCallback((nextView: AuthView = 'main') => {
    setView(nextView)
    setOpen(true)
  }, [])

  const closePrompt = useCallback(() => setOpen(false), [])

  const value = useMemo<AuthPromptContextValue>(
    () => ({ promptSignIn, closePrompt, isOpen: open }),
    [promptSignIn, closePrompt, open],
  )

  return (
    <AuthPromptContext.Provider value={value}>
      {children}
      <AuthModal open={open} onClose={closePrompt} initialView={view} />
    </AuthPromptContext.Provider>
  )
}

export function useAuthPrompt(): AuthPromptContextValue {
  const ctx = useContext(AuthPromptContext)
  if (!ctx) {
    throw new Error('useAuthPrompt must be used within AuthPromptProvider')
  }
  return ctx
}
