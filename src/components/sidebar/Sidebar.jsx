import { useChatStore } from '../../store/chatStore'
import SidebarHeader from './SidebarHeader'
import ChatFilters from './ChatFilters'
import ChatList from './ChatList'

export default function Sidebar({ onNewChat, onNewGroup, onProfile }) {
  const { search, setSearch, filter, setFilter } = useChatStore()
  return (
    <aside className="flex h-full w-full flex-col border-r border-[#d1d7db] bg-white md:w-[390px] md:min-w-[320px]">
      <SidebarHeader onNewChat={onNewChat} onNewGroup={onNewGroup} onProfile={onProfile} />
      <ChatFilters search={search} onSearch={setSearch} filter={filter} onFilter={setFilter} />
      <div className="flex items-center gap-2 bg-[#f7f8fa] px-4 py-3 text-xs text-[#54656f]">
        <span className="grid h-5 w-5 place-items-center rounded-full bg-[#00a884] text-white">✓</span>
        Connected to real-time messaging
      </div>
      <ChatList />
    </aside>
  )
}
