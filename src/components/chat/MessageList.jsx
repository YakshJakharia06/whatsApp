import { useEffect, useMemo, useRef } from 'react'
import MessageBubble from './MessageBubble'

export default function MessageList({ messages, loading = false, searchQuery = '' }) {
  const bottomRef = useRef(null)

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return messages
    return messages.filter(
      (m) =>
        m.text?.toLowerCase().includes(q) ||
        m.fileName?.toLowerCase().includes(q) ||
        m.author?.toLowerCase().includes(q)
    )
  }, [messages, searchQuery])

  useEffect(() => {
    if (!searchQuery) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages.length, searchQuery])

  return (
    <div className="chat-wallpaper min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-2.5 py-4 sm:px-4 md:px-[7%] md:py-5">
      <div className="mx-auto flex max-w-4xl flex-col gap-2">
        <div className="mx-auto mb-3 rounded-lg bg-[#fff5c4] px-3 py-2 text-center text-[11px] leading-4 text-[#54656f] shadow-sm">
          Messages are persisted and synced in real time via Socket.IO &amp; MongoDB.
        </div>

        {loading && messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#667781]">Loading messages...</p>
        ) : filteredMessages.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#667781]">
            {searchQuery ? 'No matching messages found' : 'No messages yet. Say hello!'}
          </p>
        ) : (
          filteredMessages.map((message) => (
            <MessageBubble key={message.id} message={message} searchQuery={searchQuery} />
          ))
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  )
}
