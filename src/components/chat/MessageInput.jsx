import { useEffect, useRef, useState } from 'react'
import { Smile, Paperclip, Camera, Mic, Send, Plus, X, Trash2, Image as ImageIcon, FileText } from 'lucide-react'
import { useChatStore } from '../../store/chatStore'
import { getSocket } from '../../socket/socket'

const EMOJIS = [
  '😀', '😂', '😍', '🥰', '😎', '🤔', '😅', '😭',
  '👍', '👏', '🙏', '🔥', '❤️', '🎉', '✨', '💯',
  '👋', '🤝', '☕', '🚀', '📌', '✅', '⚡', '🎶'
]

function formatDuration(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0')
  const s = String(sec % 60).padStart(2, '0')
  return `${m}:${s}`
}

export default function MessageInput({ chatId, onSend }) {
  const [text, setText] = useState('')
  const [showEmoji, setShowEmoji] = useState(false)
  const [showAttachMenu, setShowAttachMenu] = useState(false)
  const [pendingFile, setPendingFile] = useState(null)
  const [recording, setRecording] = useState(false)
  const [recordSeconds, setRecordSeconds] = useState(0)

  const inputRef = useRef(null)
  const imageInputRef = useRef(null)
  const fileInputRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  const isTypingRef = useRef(false)
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])
  const timerRef = useRef(null)
  const cancelledRef = useRef(false)

  const { replyingTo, clearReplyingTo, sendingMessage } = useChatStore()

  useEffect(() => {
    setShowEmoji(false)
    setShowAttachMenu(false)
    setPendingFile(null)
  }, [chatId])

  useEffect(() => {
    return () => {
      clearTimeout(typingTimeoutRef.current)
      clearInterval(timerRef.current)
      if (isTypingRef.current) {
        getSocket()?.emit('typing:stop', { chatId })
      }
    }
  }, [chatId])

  const emitTyping = (nextValue) => {
    const socket = getSocket()
    if (!socket || !chatId) return

    if (nextValue.trim() && !isTypingRef.current) {
      isTypingRef.current = true
      socket.emit('typing:start', { chatId })
    }

    clearTimeout(typingTimeoutRef.current)
    typingTimeoutRef.current = setTimeout(() => {
      if (isTypingRef.current) {
        isTypingRef.current = false
        socket.emit('typing:stop', { chatId })
      }
    }, 1500)
  }

  const handleChange = (e) => {
    const val = e.target.value
    setText(val)
    emitTyping(val)
  }

  const submit = async (e) => {
    e?.preventDefault()
    if ((!text.trim() && !pendingFile) || sendingMessage) return

    const socket = getSocket()
    if (isTypingRef.current) {
      isTypingRef.current = false
      socket?.emit('typing:stop', { chatId })
    }

    const currentText = text
    const currentFile = pendingFile
    setText('')
    setPendingFile(null)
    setShowEmoji(false)

    try {
      await onSend({ text: currentText, file: currentFile })
    } catch {
      setText(currentText)
      setPendingFile(currentFile)
    }
    inputRef.current?.focus()
  }

  const handleFileChosen = (e) => {
    const file = e.target.files?.[0]
    if (file) setPendingFile(file)
    setShowAttachMenu(false)
    e.target.value = ''
  }

  const startRecording = async () => {
    if (recording) return
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      audioChunksRef.current = []
      cancelledRef.current = false

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data)
      }

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        clearInterval(timerRef.current)
        setRecording(false)
        setRecordSeconds(0)

        if (cancelledRef.current || audioChunksRef.current.length === 0) return
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        await onSend({
          file: blob,
          fileName: `voice-${Date.now()}.webm`,
          typeOverride: 'audio'
        })
      }

      mediaRecorderRef.current = recorder
      recorder.start()
      setRecording(true)
      setRecordSeconds(0)
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1)
      }, 1000)
    } catch {
      alert('Microphone permission is required to record voice messages.')
    }
  }

  const stopRecording = (cancel = false) => {
    cancelledRef.current = cancel
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
  }

  return (
    <div className="relative shrink-0 bg-[#f0f2f5] pb-[env(safe-area-inset-bottom)]">
      {replyingTo && (
        <div className="flex items-center justify-between border-t border-[#e9edef] bg-[#f7f8fa] px-4 py-2 text-xs">
          <div className="min-w-0 border-l-4 border-[#00a884] pl-2.5">
            <p className="font-semibold text-[#008069]">
              {replyingTo.sender === 'me' ? 'You' : replyingTo.author || 'Contact'}
            </p>
            <p className="truncate text-[#54656f]">
              {replyingTo.text || replyingTo.fileName || 'Media attachment'}
            </p>
          </div>
          <button type="button" onClick={clearReplyingTo} className="text-[#667781] hover:text-[#111b21]">
            <X size={16} />
          </button>
        </div>
      )}

      {pendingFile && (
        <div className="flex items-center justify-between border-t border-[#e9edef] bg-white px-4 py-2 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            {pendingFile.type.startsWith('image/') ? (
              <ImageIcon size={18} className="shrink-0 text-[#00a884]" />
            ) : (
              <FileText size={18} className="shrink-0 text-[#00a884]" />
            )}
            <span className="truncate font-medium text-[#111b21]">{pendingFile.name}</span>
          </div>
          <button type="button" onClick={() => setPendingFile(null)} className="text-[#667781]">
            <X size={16} />
          </button>
        </div>
      )}

      {showEmoji && (
        <div className="absolute bottom-[68px] left-2 z-30 grid w-64 max-w-[calc(100vw-16px)] grid-cols-8 gap-1 rounded-xl bg-white p-2.5 shadow-xl ring-1 ring-black/10 sm:left-3">
          {EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                setText((prev) => prev + emoji)
                inputRef.current?.focus()
              }}
              className="rounded p-1 text-lg hover:bg-[#f0f2f5]"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {showAttachMenu && (
        <div className="absolute bottom-[68px] left-10 z-30 w-44 max-w-[calc(100vw-24px)] rounded-xl bg-white py-2 text-sm text-[#3b4a54] shadow-xl ring-1 ring-black/10 sm:left-12">
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-[#f5f6f6]"
          >
            <ImageIcon size={17} className="text-[#007bfc]" /> Photos &amp; Media
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-[#f5f6f6]"
          >
            <FileText size={17} className="text-[#7f66ff]" /> Document
          </button>
        </div>
      )}

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChosen}
      />
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileChosen}
      />

      {recording ? (
        <div className="flex min-h-[62px] items-center justify-between gap-3 px-4 py-2">
          <button
            type="button"
            onClick={() => stopRecording(true)}
            title="Cancel recording"
            className="text-red-600 hover:text-red-700"
          >
            <Trash2 size={21} />
          </button>
          <div className="flex items-center gap-2 text-sm font-medium text-[#111b21]">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
            Recording {formatDuration(recordSeconds)}
          </div>
          <button
            type="button"
            onClick={() => stopRecording(false)}
            title="Send voice message"
            className="grid h-10 w-10 place-items-center rounded-full bg-[#00a884] text-white hover:bg-[#008f72]"
          >
            <Send size={18} />
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="flex min-h-[62px] items-center gap-2 px-3 py-2 md:gap-3 md:px-5">
          <button
            type="button"
            title="Emoji"
            onClick={() => {
              setShowEmoji((v) => !v)
              setShowAttachMenu(false)
            }}
            className="text-[#54656f] hover:text-[#111b21]"
          >
            <Smile size={23} />
          </button>
          <button
            type="button"
            title="Attach file"
            onClick={() => {
              setShowAttachMenu((v) => !v)
              setShowEmoji(false)
            }}
            className="text-[#54656f] hover:text-[#111b21]"
          >
            <Paperclip size={22} />
          </button>
          <button
            type="button"
            title="Upload document"
            onClick={() => fileInputRef.current?.click()}
            className="hidden text-[#54656f] hover:text-[#111b21] md:block"
          >
            <Plus size={22} />
          </button>

          <input
            ref={inputRef}
            value={text}
            onChange={handleChange}
            placeholder="Type a message"
            className="h-10 min-w-0 flex-1 rounded-lg bg-white px-3 text-base text-[#111b21] outline-none placeholder:text-[#667781] sm:px-4 sm:text-sm"
          />

          {text.trim() || pendingFile ? (
            <button
              type="submit"
              disabled={sendingMessage}
              title="Send message"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#00a884] text-white hover:bg-[#008f72]"
            >
              <Send size={19} />
            </button>
          ) : (
            <button
              type="button"
              onClick={startRecording}
              title="Voice message"
              className="grid h-10 w-10 shrink-0 place-items-center text-[#54656f] hover:text-[#111b21]"
            >
              <Mic size={23} />
            </button>
          )}
          <button
            type="button"
            title="Send photo"
            onClick={() => imageInputRef.current?.click()}
            className="hidden text-[#54656f] hover:text-[#111b21] lg:block"
          >
            <Camera size={22} />
          </button>
        </form>
      )}
    </div>
  )
}
