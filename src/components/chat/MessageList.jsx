import { useEffect, useMemo, useRef, useState } from 'react'
import MessageBubble from './MessageBubble'
import { MessageSquareText, Phone, Image, MapPin, CircleDashed, Lock } from 'lucide-react';

export default function MessageList({ messages, loading = false, searchQuery = '' }) {
  const bottomRef = useRef(null)

  const [isModalOpen, setIsModalOpen] = useState(false);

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
        {/* 1. The Chat Banner */}
        <div
          onClick={() => setIsModalOpen(true)}
          className="mx-auto mb-3 max-w-md cursor-pointer rounded-lg bg-[#fff5c4] px-3 py-2 text-center text-[11px] leading-4 text-[#54656f] shadow-sm transition hover:brightness-95"
        >
          <Lock className="mr-1 inline-block h-3 w-3 align-text-top" />
          Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them. <span className="font-medium underline">Learn more</span>
        </div>

        {/* 2. The Modal Overlay */}
        {isModalOpen && (
          <div
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          >
            {/* Modal Card (stopPropagation prevents closing when clicking inside) */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[440px] rounded-2xl bg-[#1f2421] p-6 text-white shadow-2xl"
            >
              {/* Top Custom Illustration */}
              <div className="mb-6 mt-2 flex justify-center">
                <svg width="160" height="85" viewBox="0 0 180 95" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {/* Left Prohibited Circle */}
                  <circle cx="48" cy="48" r="24" stroke="#e9edef" strokeWidth="7" />
                  <line x1="31" y1="31" x2="65" y2="65" stroke="#e9edef" strokeWidth="7" />

                  {/* Center Padlock */}
                  <path
                    d="M74 34V24C74 15.1634 81.1634 8 90 8C98.8366 8 106 15.1634 106 24V34"
                    stroke="#dcf8c6"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <rect x="66" y="32" width="48" height="40" rx="10" fill="#dcf8c6" />
                  <circle cx="90" cy="48" r="4" fill="#1f2421" />
                  <path d="M90 50V59" stroke="#1f2421" strokeWidth="3.5" strokeLinecap="round" />

                  {/* Right Speedometer / Dial */}
                  <circle cx="132" cy="48" r="24" fill="#25d366" stroke="#1f2421" strokeWidth="3" />
                  <circle cx="132" cy="48" r="18" stroke="#1f2421" strokeWidth="2" strokeDasharray="3 4" />
                  <path d="M132 48L142 38" stroke="#1f2421" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="132" cy="48" r="3" fill="#1f2421" />

                  {/* Bottom Toggle Switch */}
                  <rect x="96" y="70" width="56" height="12" rx="6" fill="#e9edef" />
                  <rect x="96" y="70" width="34" height="12" rx="6" fill="#25d366" />
                  <circle cx="128" cy="76" r="8" fill="#25d366" stroke="#1f2421" strokeWidth="2.5" />
                </svg>
              </div>

              {/* Heading & Description */}
              <h2 className="mb-3 text-center text-[21px] font-normal tracking-tight text-[#e9edef]">
                Your chats and calls are private
              </h2>
              <p className="mb-7 px-2 text-center text-[13.5px] leading-[1.45] text-[#aebac1]">
                End-to-end encryption keeps your personal messages and calls between you and the people you choose. No one outside of the chat, not even WhatsApp, can read, listen to, or share them. This includes your:
              </p>

              {/* Feature List */}
              <ul className="mb-9 space-y-4 px-5 text-[14px] text-[#e9edef]">
                <li className="flex items-center gap-4">
                  <MessageSquareText className="h-5 w-5 shrink-0 text-[#aebac1]" />
                  <span>Text and voice messages</span>
                </li>
                <li className="flex items-center gap-4">
                  <Phone className="h-5 w-5 shrink-0 text-[#aebac1]" />
                  <span>Audio and video calls</span>
                </li>
                <li className="flex items-center gap-4">
                  <Image className="h-5 w-5 shrink-0 text-[#aebac1]" />
                  <span>Photos, videos and documents</span>
                </li>
                <li className="flex items-center gap-4">
                  <MapPin className="h-5 w-5 shrink-0 text-[#aebac1]" />
                  <span>Location sharing</span>
                </li>
                <li className="flex items-center gap-4">
                  <CircleDashed className="h-5 w-5 shrink-0 text-[#aebac1]" />
                  <span>Statuses</span>
                </li>
              </ul>

              {/* Footer Buttons */}
              <div className="flex items-center justify-end gap-5">
                <a
                  href="https://www.whatsapp.com/security"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[14px] font-medium text-[#25d366] transition hover:text-[#20bd5a]"
                >
                  Learn more
                </a>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-full bg-[#25d366] px-6 py-2 text-[14px] font-medium text-[#111b21] transition hover:bg-[#20bd5a]"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        )}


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
