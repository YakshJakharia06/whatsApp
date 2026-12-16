export default function Avatar({ src, name = 'User', size = 'md', online = false }) {
  const sizes = { sm:'h-10 w-10', md:'h-12 w-12', lg:'h-14 w-14', xl:'h-24 w-24' }
  return (
    <div className="relative shrink-0">
      <img src={src || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=dfe7e9&color=38545e`}
        alt={name} className={`${sizes[size]} rounded-full object-cover`} />
      {online && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-[#25d366]" />}
    </div>
  )
}
