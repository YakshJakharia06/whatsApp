export default function AuthInput({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-[#3b4a54]">{label}</span>
      <input
        {...props}
        className="h-11 w-full rounded-lg border border-[#d1d7db] px-3 text-base outline-none transition focus:border-[#00a884] focus:ring-2 focus:ring-[#00a884]/15 sm:text-sm"
      />
    </label>
  )
}
