import { useEffect, useRef, useState } from 'react'
import { Camera, Check, LogOut, MoreVertical, Pencil, Search, ShieldCheck, UserMinus, UserPlus, X } from 'lucide-react'
import Avatar from '../common/Avatar'
import { useAuthStore } from '../../store/authStore'
import { useChatStore } from '../../store/chatStore'
import { messagesApi, usersApi } from '../../api/endpoints'

export default function ProfileContact({ chat, onClose }) {
  const currentUser = useAuthStore((s) => s.user)
  const { updateGroup, addGroupMembers, removeGroupMember, setGroupAdmin, createDirectChat } = useChatStore()

  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState(chat?.name || '')
  const [saving, setSaving] = useState(false)
  const [addingMember, setAddingMember] = useState(false)
  const [userQuery, setUserQuery] = useState('')
  const [candidateUsers, setCandidateUsers] = useState([])
  const [memberMenuId, setMemberMenuId] = useState(null)
  const [openingId, setOpeningId] = useState(null)
  const [error, setError] = useState('')

  const avatarInputRef = useRef(null)

  useEffect(() => {
    setNameDraft(chat?.name || '')
    setEditingName(false)
    setMemberMenuId(null)
    setError('')
  }, [chat?.id, chat?.name])

  useEffect(() => {
    if (!addingMember || !chat?.group) return
    let active = true
    const timer = setTimeout(async () => {
      try {
        const { users } = await usersApi.search(userQuery)
        if (!active) return
        const memberIds = new Set((chat.participants || []).map((p) => p.id))
        setCandidateUsers(users.filter((u) => !memberIds.has(u.id)))
      } catch {
        // ignore search error
      }
    }, 160)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [addingMember, userQuery, chat?.group, chat?.participants])

  const handleSaveName = async () => {
    if (!nameDraft.trim() || saving) return
    setSaving(true)
    setError('')
    try {
      await updateGroup(chat.id, { name: nameDraft.trim() })
      setEditingName(false)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to rename group')
    } finally {
      setSaving(false)
    }
  }

  const handleGroupAvatarChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file || saving) return
    setSaving(true)
    setError('')
    try {
      const uploaded = await messagesApi.uploadFile(file)
      await updateGroup(chat.id, { avatar: uploaded.url })
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update group icon')
    } finally {
      setSaving(false)
      e.target.value = ''
    }
  }

  const handleAddMember = async (userId) => {
    if (saving) return
    setSaving(true)
    setError('')
    try {
      await addGroupMembers(chat.id, [userId])
      setAddingMember(false)
      setUserQuery('')
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to add member')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleAdmin = async (member) => {
    setMemberMenuId(null)
    setError('')
    try {
      await setGroupAdmin(chat.id, member.id, !member.isAdmin)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update admin role')
    }
  }

  const handleRemoveMember = async (member) => {
    setMemberMenuId(null)
    setError('')
    try {
      await removeGroupMember(chat.id, member.id, false)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to remove member')
    }
  }

  const handleMessageMember = async (member) => {
    if (!member?.id || member.id === currentUser?.id || openingId) return
    setMemberMenuId(null)
    setError('')
    setOpeningId(member.id)
    try {
      await createDirectChat(member.id) // opens existing 1-to-1 chat or creates it, then makes it active
      onClose()
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to open chat')
      setOpeningId(null)
    }
  }

  const handleExitGroup = async () => {
    if (!currentUser?.id || saving) return
    setSaving(true)
    try {
      await removeGroupMember(chat.id, currentUser.id, true)
      onClose()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to exit group')
      setSaving(false)
    }
  }

  return (
    <div className="absolute inset-0 z-30 flex bg-black/30">
      <section className="flex h-full w-full flex-col overflow-y-auto bg-white shadow-xl md:max-w-[390px]">
        <header className="flex h-[60px] shrink-0 items-center gap-5 bg-[#008069] px-5 text-white">
          <button onClick={onClose} aria-label="Close contact info">
            <X size={22} />
          </button>
          <h2 className="font-medium">{chat?.group ? 'Group info' : 'Contact info'}</h2>
        </header>

        <div className="flex flex-col items-center gap-3 bg-[#ededed] px-6 py-8">
          <div className="relative">
            <Avatar src={chat?.avatar} name={chat?.name} size="xl" online={chat?.online} />
            {chat?.group && chat?.isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={saving}
                  title="Change group icon"
                  className="absolute bottom-0 right-0 rounded-full bg-[#00a884] p-2 text-white shadow hover:bg-[#008f72]"
                >
                  <Camera size={16} />
                </button>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleGroupAvatarChange}
                />
              </>
            )}
          </div>

          {chat?.group && editingName ? (
            <div className="flex w-full max-w-xs items-center gap-2 border-b-2 border-[#00a884] pb-1">
              <input
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                autoFocus
                className="min-w-0 flex-1 bg-transparent text-center text-base font-medium outline-none sm:text-lg"
              />
              <button
                type="button"
                onClick={handleSaveName}
                disabled={saving}
                className="text-[#008069]"
                aria-label="Save group name"
              >
                <Check size={18} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <p className="text-lg font-medium">{chat?.name}</p>
              {chat?.group && chat?.isAdmin && (
                <button
                  type="button"
                  onClick={() => setEditingName(true)}
                  aria-label="Edit group name"
                  className="text-[#54656f] hover:text-[#111b21]"
                >
                  <Pencil size={15} />
                </button>
              )}
            </div>
          )}

          <p className="text-sm text-gray-500">
            {chat?.group
              ? `Group · ${chat.participants?.length || 0} participants`
              : chat?.online
                ? 'online'
                : 'last seen recently'}
          </p>
        </div>

        <div className="space-y-6 p-5 text-sm sm:p-6">
          {error && <p className="rounded bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}

          {!chat?.group && (
            <div>
              <p className="mb-1 text-xs text-[#008069]">About</p>
              <p>{chat?.about || 'Available'}</p>
            </div>
          )}

          {chat?.phone && (
            <div>
              <p className="mb-1 text-xs text-[#008069]">Phone</p>
              <p>{chat.phone}</p>
            </div>
          )}

          {chat?.group && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-medium text-[#008069]">
                  {chat.participants?.length || 0} participants
                </p>
                {chat.isAdmin && (
                  <button
                    type="button"
                    onClick={() => setAddingMember((v) => !v)}
                    className="flex items-center gap-1.5 rounded-full bg-[#e7fce3] px-3 py-1 text-xs font-medium text-[#008069] hover:bg-[#d9fdd3]"
                  >
                    <UserPlus size={14} /> {addingMember ? 'Close' : 'Add member'}
                  </button>
                )}
              </div>

              {addingMember && chat.isAdmin && (
                <div className="mb-4 rounded-lg border border-[#e9edef] bg-[#f7f8fa] p-2.5">
                  <div className="mb-2 flex items-center gap-2 rounded bg-white px-2.5 py-1.5">
                    <Search size={15} className="text-[#667781]" />
                    <input
                      value={userQuery}
                      onChange={(e) => setUserQuery(e.target.value)}
                      placeholder="Search contacts to add..."
                      className="min-w-0 flex-1 text-base outline-none sm:text-xs"
                    />
                  </div>
                  <div className="max-h-40 overflow-y-auto">
                    {candidateUsers.length === 0 ? (
                      <p className="py-2 text-center text-xs text-[#667781]">No contacts to add</p>
                    ) : (
                      candidateUsers.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleAddMember(u.id)}
                          className="flex w-full items-center gap-2.5 rounded px-2 py-1.5 text-left hover:bg-white"
                        >
                          <Avatar src={u.avatar} name={u.name} size="sm" />
                          <span className="truncate text-xs font-medium text-[#111b21]">{u.name}</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              {error && (
                <p className="mb-3 rounded bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>
              )}

              <div className="space-y-2.5">
                {(chat.participants || []).map((p) => {
                  const isSelf = p.id === currentUser?.id
                  return (
                    <div key={p.id} className="relative flex items-center justify-between gap-2 py-1">
                      <button
                        type="button"
                        onClick={() => handleMessageMember(p)}
                        title={isSelf ? undefined : `Message ${p.name}`}
                        className={`flex min-w-0 flex-1 items-center gap-3 rounded-md text-left ${
                          isSelf ? 'cursor-default' : 'hover:bg-[#f5f6f6]'
                        }`}
                      >
                        <Avatar src={p.avatar} name={p.name} size="sm" online={p.online} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-medium text-[#111b21]">
                              {isSelf ? 'You' : p.name}
                            </p>
                            {openingId === p.id && (
                              <span className="shrink-0 text-[10px] text-[#667781]">Opening…</span>
                            )}
                            {p.isAdmin && (
                              <span className="shrink-0 rounded bg-[#e7fce3] px-1.5 py-0.5 text-[10px] font-medium text-[#008069]">
                                Group admin
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-[#667781]">{p.about || p.email}</p>
                        </div>
                      </button>

                      {chat.isAdmin && !isSelf && (
                        <button
                          type="button"
                          onClick={() => setMemberMenuId((id) => (id === p.id ? null : p.id))}
                          className="rounded-full p-1.5 text-[#54656f] hover:bg-black/5"
                          aria-label={`Manage ${p.name}`}
                        >
                          <MoreVertical size={16} />
                        </button>
                      )}

                      {memberMenuId === p.id && (
                        <>
                          <div className="fixed inset-0 z-20" onClick={() => setMemberMenuId(null)} />
                          <div className="absolute right-0 top-9 z-30 w-48 rounded-md bg-white py-1.5 text-xs text-[#3b4a54] shadow-lg ring-1 ring-black/10">
                            <button
                              type="button"
                              onClick={() => handleToggleAdmin(p)}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#f5f6f6]"
                            >
                              <ShieldCheck size={14} className="text-[#008069]" />
                              {p.isAdmin ? 'Dismiss as admin' : 'Make group admin'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(p)}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left text-red-600 hover:bg-[#f5f6f6]"
                            >
                              <UserMinus size={14} /> Remove {p.name.split(' ')[0]}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={handleExitGroup}
                disabled={saving}
                className="mt-6 flex w-full items-center gap-3 rounded-lg border border-red-100 px-3 py-2.5 text-left font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut size={17} /> Exit group
              </button>
            </div>
          )}
        </div>
      </section>

      <button
        className="hidden flex-1 md:block"
        onClick={onClose}
        aria-label="Close contact profile"
      />
    </div>
  )
}
