import { useMemo, useState } from 'react'
import { useChatStore } from '../../store/chatStore'
import ChatHeader from './ChatHeader'
import MessageList from './MessageList'
import MessageInput from './MessageInput'

export default function ChatWindow({ chat, onBack, onProfileClick }) {
  const { messages, loadingMessages, sendMessage } = useChatStore()
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const chatMessages = useMemo(() => messages[chat.id] || [], [messages, chat.id])

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col">
      <ChatHeader
        chat={chat}
        onBack={onBack}
        onProfileClick={onProfileClick}
        searchOpen={searchOpen}
        onToggleSearch={() => setSearchOpen((v) => !v)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />
      <MessageList
        messages={chatMessages}
        loading={loadingMessages}
        searchQuery={searchOpen ? searchQuery : ''}
      />
      <MessageInput chatId={chat.id} onSend={sendMessage} />
    </section>
  )
}
