import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/auth/Login'
import Signup from './pages/auth/Signup'
import ChatPage from './pages/chat/ChatPage'
import NotFound from './pages/NotFound'
import CallModal from './components/chat/CallModal'
import WhatsAppLogo from './components/common/WhatsAppLogo'
import { useAuthStore } from './store/authStore'
import { useChatStore } from './store/chatStore'
import { useCallStore } from './store/callStore'

export default function App() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const isCheckingAuth = useAuthStore((s) => s.isCheckingAuth)
  const checkAuth = useAuthStore((s) => s.checkAuth)

  const fetchChats = useChatStore((s) => s.fetchChats)
  const bindSocketEvents = useChatStore((s) => s.bindSocketEvents)
  const resetChats = useChatStore((s) => s.reset)
  const bindCallEvents = useCallStore((s) => s.bindCallEvents)

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  useEffect(() => {
    if (!isAuthenticated) {
      resetChats()
      return
    }
    fetchChats()
    const unbindChat = bindSocketEvents()
    const unbindCall = bindCallEvents()
    return () => {
      unbindChat?.()
      unbindCall?.()
    }
  }, [isAuthenticated, fetchChats, bindSocketEvents, bindCallEvents, resetChats])

  if (isCheckingAuth) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f0f2f5]">
        <div className="flex flex-col items-center gap-3 text-[#00a884]">
          <WhatsAppLogo size={48} className="animate-pulse" />
          <p className="text-sm text-[#54656f]">Connecting to WhatsApp Clone...</p>
        </div>
      </main>
    )
  }

  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to={isAuthenticated ? '/chats' : '/login'} replace />} />
        <Route path="/login" element={isAuthenticated ? <Navigate to="/chats" replace /> : <Login />} />
        <Route path="/signup" element={isAuthenticated ? <Navigate to="/chats" replace /> : <Signup />} />
        <Route path="/chats" element={isAuthenticated ? <ChatPage /> : <Navigate to="/login" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {isAuthenticated && <CallModal />}
    </>
  )
}
