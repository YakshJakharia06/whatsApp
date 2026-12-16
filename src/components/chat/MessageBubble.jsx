import { useMemo, useState } from 'react'
import { FileText, MoreVertical, Reply, Smile, Trash2, Copy, Download } from 'lucide-react'
import MessageStatus from './MessageStatus'
import { useChatStore } from '../../store/chatStore'

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏']

function formatBytes(bytes = 0) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function MessageBubble({ message }) {
  const mine = message.sender === 'me'
  const [menuOpen, setMenuOpen] = useState(false)
  const [reactOpen, setReactOpen] = useState(false)
  const { setReplyingTo, deleteMessage, reactMessage } = useChatStore()

  const groupedReactions = useMemo(() => {
    const map = new Map()
    for (const r of message.reactions || []) {
      map.set(r.emoji, (map.get(r.emoji) || 0) + 1)
    }
    return Array.from(map.entries())
  }, [message.reactions])

  const handleCopy = () => {
    if (message.text) navigator.clipboard?.writeText(message.text)
    setMenuOpen(false)
  }

  return (
    <div className={`group relative flex ${mine ? 'justify-end' : 'justify-start'} ${groupedReactions.length ? 'mb-3' : ''}`}>
      <div
        className={`relative max-w-[88%] px-3 pb-2 pt-2 shadow-sm sm:max-w-[78%] md:max-w-[70%] ${
          mine ? 'message-out bg-[#d9fdd3]' : 'message-in bg-white'
        }`}
      >
        {message.author && (
          <p className="mb-1 pr-10 text-xs font-semibold text-[#e16b45]">{message.author}</p>
        )}

        {message.replyTo && !message.deletedForEveryone && (
          <div className="mb-1.5 rounded border-l-4 border-[#00a884] bg-black/5 px-2.5 py-1.5 text-xs">
            <p className="font-semibold text-[#008069]">{message.replyTo.author}</p>
            <p className="truncate text-[#54656f]">{message.replyTo.text}</p>
          </div>
        )}

        {message.deletedForEveryone ? (
          <p className="italic text-[13px] text-[#667781]">This message was deleted</p>
        ) : (
          <>
            {message.type === 'image' && message.mediaUrl && (
              <a href={message.mediaUrl} target="_blank" rel="noreferrer" className="mb-1.5 block overflow-hidden rounded-md">
                <img
                  src={message.mediaUrl}
                  alt={message.fileName || 'Shared photo'}
                  className="max-h-72 w-full rounded-md object-cover"
                />
              </a>
            )}

            {message.type === 'audio' && message.mediaUrl && (
              <div className="mb-1">
                <audio controls src={message.mediaUrl} className="h-9 w-48 max-w-full sm:w-64" />
              </div>
            )}

            {message.type === 'file' && message.mediaUrl && (
              <a
                href={message.mediaUrl}
                target="_blank"
                rel="noreferrer"
                download={message.fileName || 'attachment'}
                className="mb-1.5 flex items-center gap-2.5 rounded-md bg-black/5 px-3 py-2 text-xs hover:bg-black/10"
              >
                <FileText size={20} className="shrink-0 text-[#008069]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-[#111b21]">{message.fileName || 'Attachment'}</p>
                  {message.fileSize > 0 && <p className="text-[#667781]">{formatBytes(message.fileSize)}</p>}
                </div>
                <Download size={16} className="shrink-0 text-[#54656f]" />
              </a>
            )}

            {message.text && (
              <p className="whitespace-pre-wrap break-words pr-8 text-[14px] leading-[1.45] text-[#111b21]">
                {message.text}
              </p>
            )}
          </>
        )}

        <div className="mt-1 flex items-center justify-end gap-1">
          <span className="text-[10px] text-[#667781]">{message.time}</span>
          {mine && <MessageStatus status={message.status} />}
        </div>

        {groupedReactions.length > 0 && (
          <div className={`absolute -bottom-3 flex gap-1 ${mine ? 'right-2' : 'left-2'}`}>
            {groupedReactions.map(([emoji, count]) => (
              <button
                key={emoji}
                type="button"
                onClick={() => reactMessage(message.id, emoji)}
                className="flex items-center gap-0.5 rounded-full bg-white px-1.5 py-0.5 text-[11px] shadow ring-1 ring-black/10 hover:bg-[#f5f6f6]"
              >
                <span>{emoji}</span>
                {count > 1 && <span className="text-[#54656f]">{count}</span>}
              </button>
            ))}
          </div>
        )}

        {!message.deletedForEveryone && (
          <div className="absolute right-1 top-1 flex items-center gap-0.5 rounded-full bg-black/5 px-0.5 py-0.5 transition focus-within:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:bg-white/90 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:shadow-sm [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100">
            <button
              type="button"
              title="React"
              onClick={() => {
                setReactOpen((v) => !v)
                setMenuOpen(false)
              }}
              className="rounded-full p-1 text-[#667781] hover:bg-black/5"
            >
              <Smile size={13} />
            </button>
            <button
              type="button"
              title="Message options"
              onClick={() => {
                setMenuOpen((v) => !v)
                setReactOpen(false)
              }}
              className="rounded-full p-1 text-[#667781] hover:bg-black/5"
            >
              <MoreVertical size={13} />
            </button>
          </div>
        )}

        {reactOpen && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setReactOpen(false)} />
            <div
              className={`absolute -top-11 z-30 flex max-w-[calc(100vw-2rem)] items-center gap-1 rounded-full bg-white px-2 py-1 shadow-lg ring-1 ring-black/10 ${
                mine ? 'right-0' : 'left-0'
              }`}
            >
              {QUICK_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    reactMessage(message.id, emoji)
                    setReactOpen(false)
                  }}
                  className="rounded-full p-1 text-base transition hover:scale-125"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </>
        )}

        {menuOpen && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
            <div
              className={`absolute top-7 z-30 w-44 max-w-[calc(100vw-2rem)] rounded-md bg-white py-1.5 text-xs text-[#3b4a54] shadow-lg ring-1 ring-black/10 ${
                mine ? 'right-0' : 'left-0'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setReplyingTo(message)
                  setMenuOpen(false)
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#f5f6f6]"
              >
                <Reply size={14} /> Reply
              </button>
              {message.text && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#f5f6f6]"
                >
                  <Copy size={14} /> Copy text
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  deleteMessage(message.id, 'me')
                  setMenuOpen(false)
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#f5f6f6]"
              >
                <Trash2 size={14} /> Delete for me
              </button>
              {mine && (
                <button
                  type="button"
                  onClick={() => {
                    deleteMessage(message.id, 'everyone')
                    setMenuOpen(false)
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-red-600 hover:bg-[#f5f6f6]"
                >
                  <Trash2 size={14} /> Delete for everyone
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
