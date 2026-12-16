import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import AuthInput from '../../components/auth/AuthInput'
import { useAuthStore } from '../../store/authStore'
import { COUNTRY_CODES } from '../../data/countryCodes'

export default function Signup() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [countryIso, setCountryIso] = useState('IN')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const { signup, authLoading, authError, clearError } = useAuthStore()
  const navigate = useNavigate()

  useEffect(() => {
    clearError()
  }, [clearError])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (password.length < 6) return setError('Password must contain at least 6 characters.')
    if (password !== confirm) return setError('Passwords do not match.')

    // Build "+<country code><number>", e.g. "+919855651254"
    const dial = COUNTRY_CODES.find((c) => c.iso === countryIso)?.dial || '+91'
    const nationalNumber = phoneNumber.replace(/\D/g, '').replace(/^0+/, '') // drop a leading 0 (trunk prefix)
    const fullPhone = `${dial}${nationalNumber}`
    if (!/^\+[1-9]\d{6,14}$/.test(fullPhone)) {
      return setError('Enter a valid phone number for the selected country.')
    }

    const ok = await signup(name, email, password, fullPhone)
    if (ok) navigate('/chats')
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Connect with friends and family"
      footer={
        <>
          Already have an account?{' '}
          <Link className="font-semibold text-[#00a884]" to="/login">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <AuthInput
          label="Full name"
          type="text"
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <AuthInput
          label="Email address"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <div>
          <span className="mb-2 block text-sm font-medium text-[#3b4a54]">Phone number</span>
          <div className="flex gap-2">
            <select
              value={countryIso}
              onChange={(e) => setCountryIso(e.target.value)}
              aria-label="Country code"
              className="h-11 w-[108px] shrink-0 rounded-lg border border-[#d1d7db] bg-white px-2 text-base outline-none transition focus:border-[#00a884] focus:ring-2 focus:ring-[#00a884]/15 sm:text-sm"
            >
              {COUNTRY_CODES.map((c) => (
                <option key={c.iso} value={c.iso}>
                  {c.iso} {c.dial}
                </option>
              ))}
            </select>
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="9855651254"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 14))}
              required
              className="h-11 min-w-0 flex-1 rounded-lg border border-[#d1d7db] px-3 text-base outline-none transition focus:border-[#00a884] focus:ring-2 focus:ring-[#00a884]/15 sm:text-sm"
            />
          </div>
        </div>

        <AuthInput
          label="Password"
          type="password"
          placeholder="At least 6 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <AuthInput
          label="Confirm password"
          type="password"
          placeholder="Repeat password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
        />
        {(error || authError) && <p className="text-sm text-red-600">{error || authError}</p>}
        <button
          disabled={authLoading}
          className="h-11 w-full rounded-lg bg-[#00a884] font-semibold text-white transition hover:bg-[#008f72]"
        >
          {authLoading ? 'Creating account...' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  )
}