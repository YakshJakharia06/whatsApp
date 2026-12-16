export default function IconButton({ icon: Icon, label, onClick, className = '' }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#54656f] transition hover:bg-black/5 active:bg-black/10 sm:h-10 sm:w-10 ${className}`}
    >
      <Icon size={20} strokeWidth={1.8} />
    </button>
  )
}
