import { useRef, useState } from 'react'
import { X, Camera, Pencil, Check, LogOut } from 'lucide-react'
import { getErrorMessage } from '../../api/client'
import Avatar from '../common/Avatar'
import { useAuthStore } from '../../store/authStore'

export default function ProfilePanel({ onClose }) {
  const { user, logout, updateProfile, uploadAvatar } = useAuthStore()
  const [editingField, setEditingField] = useState(null)
  const [nameDraft, setNameDraft] = useState(user?.name || '')
  const [aboutDraft, setAboutDraft] = useState(user?.about || 'Available')
  const [phoneDraft, setPhoneDraft] = useState(user?.phone || '')
  const [phoneError, setPhoneError] = useState('')
  const [saving, setSaving] = useState(false)
  const fileRef = useRef(null)

  const saveName = async () => {
    if (!nameDraft.trim()) return
    setSaving(true)
    try {
      await updateProfile({ name: nameDraft.trim() })
      setEditingField(null)
    } finally {
      setSaving(false)
    }
  }

  const saveAbout = async () => {
    setSaving(true)
    try {
      await updateProfile({ about: aboutDraft.trim() || 'Available' })
      setEditingField(null)
    } finally {
      setSaving(false)
    }
  }

  const savePhone = async () => {
    setSaving(true)
    setPhoneError('')
    try {
      await updateProfile({ phone: phoneDraft.trim() })
      setEditingField(null)
    } catch (err) {
      setPhoneError(getErrorMessage(err, 'Failed to save phone number'))
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setSaving(true)
    try {
      await uploadAvatar(file)
    } finally {
      setSaving(false)
      e.target.value = ''
    }
  }

  return (
    <div className="absolute inset-0 z-20 flex bg-black/30">
      <section className="flex h-full w-full flex-col overflow-y-auto bg-white shadow-xl md:max-w-[390px]">
        <header className="flex h-[60px] items-center gap-5 bg-[#008069] px-5 text-white">
          <button onClick={onClose} aria-label="Close profile">
            <X size={22} />
          </button>
          <h2 className="font-medium">Profile</h2>
        </header>

        <div className="flex flex-col items-center gap-4 bg-[#ededed] px-6 py-10">
          <div className="relative">
            <Avatar src={user?.avatar} name={user?.name} size="xl" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={saving}
              title="Change profile photo"
              className="absolute bottom-0 right-0 rounded-full bg-[#00a884] p-2 text-white shadow hover:bg-[#008f72]"
            >
              <Camera size={17} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarChange}
            />
          </div>
          <p className="text-lg font-medium">{user?.name}</p>
          {user?.email && <p className="text-xs text-[#667781]">{user.email}</p>}
        </div>

        <div className="space-y-7 p-6 text-sm">
          <div>
            <p className="mb-2 text-xs text-[#008069]">Your name</p>
            {editingField === 'name' ? (
              <div className="flex items-center gap-2 border-b-2 border-[#00a884] pb-1">
                <input
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && saveName()}
                  autoFocus
                  className="flex-1 outline-none"
                />
                <button
                  type="button"
                  onClick={saveName}
                  disabled={saving}
                  className="text-[#00a884]"
                  aria-label="Save name"
                >
                  <Check size={18} />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span>{user?.name}</span>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(user?.name || '')
                    setEditingField('name')
                  }}
                  aria-label="Edit name"
                >
                  <Pencil size={17} className="text-[#8696a0] hover:text-[#54656f]" />
                </button>
              </div>
            )}
          </div>

          <div>
            <p className="mb-2 text-xs text-[#008069]">About</p>
            {editingField === 'about' ? (
              <div className="flex items-center gap-2 border-b-2 border-[#00a884] pb-1">
                <input
                  value={aboutDraft}
                  onChange={(e) => setAboutDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && saveAbout()}
                  autoFocus
                  className="flex-1 outline-none"
                />
                <button
                  type="button"
                  onClick={saveAbout}
                  disabled={saving}
                  className="text-[#00a884]"
                  aria-label="Save about"
                >
                  <Check size={18} />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span>{user?.about || 'Available'}</span>
                <button
                  type="button"
                  onClick={() => {
                    setAboutDraft(user?.about || 'Available')
                    setEditingField('about')
                  }}
                  aria-label="Edit about"
                >
                  <Pencil size={17} className="text-[#8696a0] hover:text-[#54656f]" />
                </button>
              </div>
            )}
          </div>

          <div>
            <p className="mb-2 text-xs text-[#008069]">Phone</p>
            {editingField === 'phone' ? (
              <>
                <div className="flex items-center gap-2 border-b-2 border-[#00a884] pb-1">
                  <input
                    value={phoneDraft}
                    onChange={(e) => setPhoneDraft(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && savePhone()}
                    type="tel"
                    placeholder="+91 98765 43210"
                    autoFocus
                    className="flex-1 outline-none"
                  />
                  <button
                    type="button"
                    onClick={savePhone}
                    disabled={saving}
                    className="text-[#00a884]"
                    aria-label="Save phone number"
                  >
                    <Check size={18} />
                  </button>
                </div>
                {phoneError && <p className="mt-1.5 text-xs text-red-600">{phoneError}</p>}
              </>
            ) : (
              <div className="flex items-center justify-between">
                <span className={user?.phone ? '' : 'text-[#8696a0]'}>
                  {user?.phone || 'Add phone number'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setPhoneDraft(user?.phone || '')
                    setPhoneError('')
                    setEditingField('phone')
                  }}
                  aria-label="Edit phone number"
                >
                  <Pencil size={17} className="text-[#8696a0] hover:text-[#54656f]" />
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-3 font-medium text-red-600 hover:text-red-700"
          >
            <LogOut size={18} /> Log out
          </button>
        </div>
      </section>
      <button className="hidden flex-1 md:block" onClick={onClose} aria-label="Close profile panel" />
    </div>
  )
}