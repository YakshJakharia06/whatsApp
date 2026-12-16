import { Search, X } from 'lucide-react'

const filters = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'groups', label: 'Groups' }
]

export default function ChatFilters({ search, onSearch, filter, onFilter }) {
  return (
    <div className="border-b border-[#e9edef] px-3 pb-3 pt-2">
      <div className="flex h-9 items-center gap-3 rounded-lg bg-[#f0f2f5] px-3">
        <Search size={17} className="shrink-0 text-[#54656f]" />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search or start a new chat"
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[#667781] sm:text-sm"
        />
        {search && (
          <button type="button" onClick={() => onSearch('')} aria-label="Clear search">
            <X size={16} className="text-[#667781]" />
          </button>
        )}
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-0.5">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onFilter(item.id)}
            className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs ${
              filter === item.id
                ? 'border-[#d9fdd3] bg-[#d9fdd3] text-[#176b5b]'
                : 'border-[#e9edef] text-[#54656f] hover:bg-[#f5f6f6]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  )
}
