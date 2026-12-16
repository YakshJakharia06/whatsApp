import { useMemo } from 'react'
import { useChatStore } from '../../store/chatStore'
import ChatItem from './ChatItem'

export default function ChatList() {
  const { chats, search, filter, activeChatId, setActiveChat } = useChatStore()
  const visibleChats = useMemo(() => chats.filter(chat => {
    const matchesSearch = chat.name.toLowerCase().includes(search.toLowerCase())
    const matchesFilter = filter === 'all' || (filter === 'unread' && chat.unread > 0) ||
      (filter === 'groups' && chat.group) || (filter === 'favorites' && chat.pinned)
    return matchesSearch && matchesFilter
  }), [chats, search, filter])

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {visibleChats.length ? visibleChats.map(chat =>
          <ChatItem key={chat.id} chat={chat} active={activeChatId === chat.id} onClick={() => setActiveChat(chat.id)} />
        ) : <p className="px-5 py-8 text-center text-sm text-[#667781]">No chats found</p>}
      </div>
    </>
  )
}
