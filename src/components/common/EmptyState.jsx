import { MessageCircle } from 'lucide-react'

export default function EmptyState() {
  return (
    <div className="flex h-full flex-col items-center justify-center bg-[#f7f9fa] px-8 text-center">
      <div className="mb-7 grid h-52 w-52 place-items-center rounded-full bg-[#e8f3ef]">
        <MessageCircle size={92} strokeWidth={1} className="text-[#00a884]" />
      </div>
      <h2 className="text-3xl font-light text-[#41525d]">Keep your phone connected</h2>
      <p className="mt-4 max-w-lg text-sm leading-6 text-[#667781]">
        Select a chat from the sidebar or start a new conversation to send real-time messages,
        photos, files, voice notes, and calls.
      </p>
    </div>
  )
}
