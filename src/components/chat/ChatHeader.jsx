import { useState } from 'react'
import { ArrowLeft, Search, MoreVertical, Phone, Video, X } from 'lucide-react'
import Avatar from '../common/Avatar'
import IconButton from '../common/IconButton'
import { useChatStore } from '../../store/chatStore'
import { useCallStore } from '../../store/callStore'

function formatLastSeen(lastSeen) {
  if (!lastSeen) return 'last seen recently'
  const date = new Date(lastSeen)
  if (Number.isNaN(date.getTime())) return 'last seen recently'
  return `last seen ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
}

export default function ChatHeader({
  chat,
  onBack,
  onProfileClick,
  searchOpen,
  onToggleSearch,
  searchQuery,
  onSearchChange
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const typingUsers = useChatStore((s) => s.typingByChat[chat.id])
  const { togglePinChat, clearChatMessages, setActiveChat } = useChatStore()
  const startCall = useCallStore((s) => s.startCall)

  const typingNames = typingUsers ? Object.values(typingUsers) : []
  const subtitle =
    typingNames.length > 0
      ? chat.group
        ? `${typingNames[0]} is typing...`
        : 'typing...'
      : chat.online
        ? 'online'
        : chat.group
          ? chat.members || 'Group'
          : formatLastSeen(chat.lastSeen)

  const handleCall = (callType) => {
    if (chat.group || !chat.peerId) return
    startCall({
      peer: { id: chat.peerId, name: chat.name, avatar: chat.avatar },
      chatId: chat.id,
      callType
    })
  }

  return (
    <header className="relative shrink-0 border-b border-[#e9edef] bg-[#f0f2f5]">
      <div className="flex h-[60px] items-center justify-between gap-2 px-2 sm:px-3 md:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
          <button
            type="button"
            onClick={onBack}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#54656f] hover:bg-black/5 active:bg-black/10 md:hidden"
            aria-label="Back to chats"
          >
            <ArrowLeft size={20} />
          </button>

          <button
            type="button"
            onClick={onProfileClick}
            className="flex min-w-0 flex-1 items-center gap-2.5 text-left sm:gap-3"
          >
            <Avatar src={chat.avatar} name={chat.name} size="sm" online={chat.online} />

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-[15px] font-medium text-[#111b21] sm:text-[16px]">
                {chat.name}
              </h2>
              <p
                className={`truncate text-xs ${
                  typingNames.length > 0 ? 'font-medium text-[#00a884]' : 'text-[#667781]'
                }`}
              >
                {subtitle}
              </p>
            </div>
          </button>
        </div>

        <div className="flex shrink-0 items-center">
          {!chat.group && (
            <>
              <IconButton icon={Video} label="Video call" onClick={() => handleCall('video')} />
              <IconButton icon={Phone} label="Voice call" onClick={() => handleCall('audio')} />
            </>
          )}
          <IconButton
            icon={Search}
            label="Search in conversation"
            onClick={onToggleSearch}
            className="hidden sm:grid"
          />
          <IconButton
            icon={MoreVertical}
            label="More options"
            onClick={() => setMenuOpen((v) => !v)}
          />
        </div>
      </div>

      {searchOpen && (
        <div className="flex items-center gap-2 border-t border-[#e9edef] bg-white px-3 py-2 sm:px-4">
          <Search size={16} className="shrink-0 text-[#667781]" />
          <input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search messages in this chat..."
            autoFocus
            className="min-w-0 flex-1 text-base outline-none sm:text-sm"
          />
          <button
            type="button"
            onClick={() => {
              onSearchChange('')
              onToggleSearch()
            }}
            className="p-1 text-[#667781] hover:text-[#111b21]"
            aria-label="Close message search"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {menuOpen && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
          <div className="absolute right-3 top-14 z-30 w-48 rounded-md bg-white py-2 text-sm text-[#3b4a54] shadow-lg ring-1 ring-black/5">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                onToggleSearch()
              }}
              className="w-full px-4 py-2.5 text-left hover:bg-[#f5f6f6] sm:hidden"
            >
              Search messages
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                onProfileClick()
              }}
              className="w-full px-4 py-2.5 text-left hover:bg-[#f5f6f6]"
            >
              {chat.group ? 'Group info' : 'Contact info'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                togglePinChat(chat.id)
              }}
              className="w-full px-4 py-2.5 text-left hover:bg-[#f5f6f6]"
            >
              {chat.pinned ? 'Unpin chat' : 'Pin chat'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                clearChatMessages(chat.id)
              }}
              className="w-full px-4 py-2.5 text-left hover:bg-[#f5f6f6]"
            >
              Clear messages
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                setActiveChat(null)
              }}
              className="w-full px-4 py-2.5 text-left hover:bg-[#f5f6f6]"
            >
              Close chat
            </button>
          </div>
        </>
      )}
    </header>
  )
}
