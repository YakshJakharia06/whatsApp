import { Check, CheckCheck, Pin } from 'lucide-react'
import Avatar from '../common/Avatar'

export default function ChatItem({ chat, active, onClick }) {
  return <button onClick={onClick} className={`flex w-full items-center gap-3 px-3 text-left transition hover:bg-[#f5f6f6] ${active ? 'bg-[#f0f2f5]' : 'bg-white'}`}>
    <Avatar src={chat.avatar} name={chat.name} size="lg" online={chat.online} />
    <span className="flex min-w-0 flex-1 flex-col border-b border-[#f0f2f5] py-4">
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-[16px] text-[#111b21]">{chat.name}</span>
        <span className={`shrink-0 text-[11px] ${chat.unread ? 'text-[#00a884]' : 'text-[#667781]'}`}>{chat.time}</span>
      </span>
      <span className="mt-1 flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1 truncate text-[13px] text-[#667781]">
          {chat.status === 'read' && <CheckCheck size={15} className="shrink-0 text-[#53bdeb]" />}
          {chat.status === 'sent' && <Check size={15} className="shrink-0" />}
          <span className="truncate">{chat.lastMessage}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {chat.pinned && <Pin size={13} className="text-[#8696a0]" />}
          {chat.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#25d366] px-1 text-[11px] font-semibold text-white">{chat.unread}</span>}
        </span>
      </span>
    </span>
  </button>
}
