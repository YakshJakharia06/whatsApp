import { useState } from 'react'
import { MessageSquarePlus, MoreVertical, Users } from 'lucide-react'
import Avatar from '../common/Avatar'
import IconButton from '../common/IconButton'
import { useAuthStore } from '../../store/authStore'

export default function SidebarHeader({ onNewChat, onNewGroup, onProfile }) {
  const { user, logout } = useAuthStore()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="relative flex h-[60px] items-center justify-between bg-[#f0f2f5] px-4">
      <button onClick={onProfile} className="rounded-full" title="Profile">
        <Avatar src={user?.avatar} name={user?.name} />
      </button>
      <div className="flex items-center">
        <IconButton icon={Users} label="New group" onClick={onNewGroup} />
        <IconButton icon={MessageSquarePlus} label="New chat" onClick={onNewChat} />
        <IconButton icon={MoreVertical} label="Menu" onClick={() => setMenuOpen((v) => !v)} />
      </div>

      {menuOpen && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setMenuOpen(false)} />
          <div className="absolute right-4 top-14 z-30 w-44 rounded-md bg-white py-2 text-sm text-[#3b4a54] shadow-lg ring-1 ring-black/5">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                onProfile()
              }}
              className="w-full px-4 py-2.5 text-left hover:bg-[#f5f6f6]"
            >
              Profile
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                onNewGroup()
              }}
              className="w-full px-4 py-2.5 text-left hover:bg-[#f5f6f6]"
            >
              New group
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false)
                logout()
              }}
              className="w-full px-4 py-2.5 text-left text-red-600 hover:bg-[#f5f6f6]"
            >
              Log out
            </button>
          </div>
        </>
      )}
    </header>
  )
}
