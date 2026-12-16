import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import AuthLayout from '../../components/auth/AuthLayout'
import AuthInput from '../../components/auth/AuthInput'
import { useAuthStore } from '../../store/authStore'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const { login, authLoading, authError, clearError } = useAuthStore()
  const navigate = useNavigate()

  useEffect(() => {
    clearError()
  }, [clearError])

  const submit = async (e) => {
    e.preventDefault()
    const ok = await login(email, password)
    if (ok) navigate('/chats')
  }

  const fillDemo = () => {
    setEmail('alex@demo.com')
    setPassword('password123')
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue to your messages"
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link className="font-semibold text-[#00a884]" to="/signup">
            Create account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <AuthInput
          label="Email address"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <div className="relative">
          <AuthInput
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-[38px] text-[#667781]"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {authError && <p className="text-sm text-red-600">{authError}</p>}

        <button
          disabled={authLoading}
          className="h-11 w-full rounded-lg bg-[#00a884] font-semibold text-white transition hover:bg-[#008f72]"
        >
          {authLoading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <div className="mt-4 text-center">
        <button
          type="button"
          onClick={fillDemo}
          className="text-xs font-medium text-[#008069] hover:underline"
        >
          Fill demo credentials (alex@demo.com)
        </button>
      </div>
    </AuthLayout>
  )
}
