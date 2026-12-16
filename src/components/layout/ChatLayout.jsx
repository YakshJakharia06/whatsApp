import { useState } from 'react'
import { useChatStore } from '../../store/chatStore'
import Sidebar from '../sidebar/Sidebar'
import ChatWindow from '../chat/ChatWindow'
import EmptyState from '../common/EmptyState'
import ProfilePanel from '../panels/ProfilePanel'
import ProfileContact from '../panels/ProfileContact'
import NewChatPanel from '../panels/NewChatPanel'

export default function ChatLayout() {
  const { chats, activeChatId, setActiveChat } = useChatStore()
  const [showContactProfile, setShowContactProfile] = useState(false)
  const [panel, setPanel] = useState(null)

  const activeChat = chats.find((chat) => chat.id === activeChatId)

  return (
    <main className="app-shell relative flex h-[100dvh] w-full overflow-hidden md:my-5 md:h-[calc(100dvh-40px)] md:max-w-[1600px]">
      <div className={`${activeChatId ? 'hidden md:flex' : 'flex'} w-full h-full shrink-0 md:w-auto`}>
        <Sidebar
          onNewChat={() => setPanel('new-chat')}
          onNewGroup={() => setPanel('new-group')}
          onProfile={() => setPanel('profile')}
        />
      </div>

      {activeChat ? (
        <div className="flex h-full min-w-0 flex-1">
          <ChatWindow
            chat={activeChat}
            onBack={() => setActiveChat(null)}
            onProfileClick={() => setShowContactProfile(true)}
          />
        </div>
      ) : (
        <div className="hidden min-w-0 flex-1 md:block">
          <EmptyState />
        </div>
      )}

      {panel === 'profile' && <ProfilePanel onClose={() => setPanel(null)} />}

      {showContactProfile && activeChat && (
        <ProfileContact chat={activeChat} onClose={() => setShowContactProfile(false)} />
      )}

      {(panel === 'new-chat' || panel === 'new-group') && (
        <NewChatPanel
          initialMode={panel === 'new-group' ? 'group' : 'chat'}
          onClose={() => setPanel(null)}
        />
      )}
    </main>
  )
}
