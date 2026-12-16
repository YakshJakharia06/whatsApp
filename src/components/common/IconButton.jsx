export default function IconButton({ icon: Icon, label, onClick, className = '' }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick}
    className={`grid h-10 w-10 place-items-center rounded-full text-[#54656f] transition hover:bg-black/5 ${className}`}>
    <Icon size={21} strokeWidth={1.8} />
  </button>
}
