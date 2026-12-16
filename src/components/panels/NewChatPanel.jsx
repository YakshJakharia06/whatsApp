import { useEffect, useState } from 'react'
import { ArrowLeft, Check, Search, Users } from 'lucide-react'
import { usersApi } from '../../api/endpoints'
import { useChatStore } from '../../store/chatStore'
import ChatWindow from '../chat/ChatWindow'
import Avatar from '../common/Avatar'

export default function NewChatPanel({ onClose, initialMode = 'chat' }) {
  const [mode, setMode] = useState(initialMode) // 'chat' | 'group'
  const [query, setQuery] = useState('')
  const [contacts, setContacts] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState([])
  const [groupName, setGroupName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { createDirectChat, createGroupChat } = useChatStore()
  const { chats, activeChatId, setActiveChat } = useChatStore()
  const activeChat = chats.find((chat) => chat.id === activeChatId)

  useEffect(() => {
    let active = true
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const { users } = await usersApi.search(query)
        if (active) setContacts(users)
      } catch (err) {
        console.error('Failed to search users:', err)
      } finally {
        if (active) setLoading(false)
      }
    }, 180)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query])

  const handleSelectDirect = async (contact) => {
    if (submitting) return
    setSubmitting(true)
    try {
      await createDirectChat(contact.id)
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  const toggleGroupMember = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const handleCreateGroup = async (e) => {
    e.preventDefault()
    if (!groupName.trim() || selectedIds.length === 0 || submitting) return
    setSubmitting(true)
    try {
      await createGroupChat({ name: groupName.trim(), participantIds: selectedIds })
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="absolute inset-0 z-20 flex bg-black/30">
      <section className="flex h-full w-full flex-col bg-white shadow-xl md:max-w-[390px]">
        <header className="flex h-[60px] shrink-0 items-center justify-between bg-[#008069] px-4 text-white sm:px-5">
          <div className="flex items-center gap-4 sm:gap-5">
            <button onClick={onClose} aria-label="Back">
              <ArrowLeft size={22} />
            </button>
            <h2 className="font-medium">{mode === 'group' ? 'New group' : 'New chat'}</h2>
          </div>
          <button
            type="button"
            onClick={() => setMode(mode === 'group' ? 'chat' : 'group')}
            className="whitespace-nowrap rounded-md bg-white/15 px-2.5 py-1 text-xs font-medium hover:bg-white/25"
          >
            {mode === 'group' ? '1-on-1 Chat' : 'New Group'}
          </button>
        </header>

        <div className="m-3 flex items-center gap-3 rounded-lg bg-[#f0f2f5] px-3 py-2">
          <Search size={18} className="shrink-0 text-[#667781]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, or phone"
            className="w-full bg-transparent text-base outline-none sm:text-sm"
          />
        </div>

        {mode === 'group' && (
          <form onSubmit={handleCreateGroup} className="border-b border-[#e9edef] px-4 pb-3">
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#e7fce3] text-[#008069]">
                <Users size={18} />
              </div>
              <input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Group subject (required)"
                className="min-w-0 flex-1 border-b border-[#00a884] py-1.5 text-base outline-none sm:text-sm"
              />
              <button
                type="submit"
                disabled={!groupName.trim() || selectedIds.length === 0 || submitting}
                className="rounded-lg bg-[#00a884] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#008f72]"
              >
                Create ({selectedIds.length})
              </button>
            </div>
          </form>
        )}

        <p className="px-5 py-2 text-xs font-medium uppercase text-[#008069]">
          {mode === 'group' ? 'Select group participants' : 'Contacts on WhatsApp'}
        </p>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {loading ? (
            <p className="px-5 py-6 text-center text-sm text-[#667781]">Loading contacts...</p>
          ) : contacts.length === 0 ? (
            <p className="px-5 py-6 text-center text-sm text-[#667781]">No contacts found</p>
          ) : (
            contacts.map((contact) => {
              const checked = selectedIds.includes(contact.id)
              return (
                <button
                  key={contact.id}
                  type="button"
                  onClick={() =>
                    mode === 'group' ? toggleGroupMember(contact.id) : handleSelectDirect(contact)
                  }
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#f5f6f6]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    
                    <Avatar src={contact.avatar} name={contact.name} online={contact.online} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#111b21]">{contact.name}</p>
                      <p className="truncate text-xs text-[#667781]">{contact.about || contact.email}</p>
                    </div>
                  </div>
                  {mode === 'group' && (
                    
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded border ${checked
                          ? 'border-[#00a884] bg-[#00a884] text-white'
                          : 'border-[#c5cdd2]'
                        }`}
                    >
                      {checked && <Check size={13} />}
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>
      </section>
      <button className="hidden flex-1 md:block" onClick={onClose} aria-label="Close new chat" />
    </div>
  )
}
