import { Link } from 'react-router-dom'
export default function NotFound() {
  return <main className="grid min-h-screen place-items-center bg-[#f7f9fa] p-6 text-center">
    <div><h1 className="text-6xl font-light text-[#00a884]">404</h1><p className="mt-3 text-[#54656f]">This page could not be found.</p><Link to="/chats" className="mt-6 inline-block rounded-lg bg-[#00a884] px-5 py-3 text-sm font-semibold text-white">Go to chats</Link></div>
  </main>
}
