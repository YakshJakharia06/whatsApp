import { X } from 'lucide-react'
import Avatar from '../common/Avatar'

export default function ProfileContact({ chat, onClose }) {
  return (
    <div className="absolute inset-0 z-30 flex bg-black/30">
      <section className="flex h-full w-full max-w-[390px] flex-col overflow-y-auto bg-white shadow-xl">
        <header className="flex h-[60px] shrink-0 items-center gap-5 bg-[#008069] px-5 text-white">
          <button onClick={onClose} aria-label="Close contact info">
            <X size={22} />
          </button>
          <h2 className="font-medium">{chat?.group ? 'Group info' : 'Contact info'}</h2>
        </header>

        <div className="flex flex-col items-center gap-3 bg-[#ededed] px-6 py-8">
          <Avatar src={chat?.avatar} name={chat?.name} size="xl" online={chat?.online} />
          <p className="text-lg font-medium">{chat?.name}</p>
          <p className="text-sm text-gray-500">
            {chat?.group
              ? `${chat.participants?.length || 0} participants`
              : chat?.online
                ? 'online'
                : 'last seen recently'}
          </p>
        </div>

        <div className="space-y-6 p-6 text-sm">
          <div>
            <p className="mb-1 text-xs text-[#008069]">About</p>
            <p>{chat?.about || 'Available'}</p>
          </div>

          {chat?.phone && (
            <div>
              <p className="mb-1 text-xs text-[#008069]">Phone</p>
              <p>{chat.phone}</p>
            </div>
          )}

          {chat?.group && chat?.participants?.length > 0 && (
            <div>
              <p className="mb-2 text-xs text-[#008069]">Participants</p>
              <div className="space-y-2.5">
                {chat.participants.map((p) => (
                  <div key={p.id} className="flex items-center gap-3">
                    <Avatar src={p.avatar} name={p.name} size="sm" online={p.online} />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#111b21]">{p.name}</p>
                      <p className="truncate text-xs text-[#667781]">{p.about || p.email}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <button
        className="flex-1"
        onClick={onClose}
        aria-label="Close contact profile"
      />
    </div>
  )
}
