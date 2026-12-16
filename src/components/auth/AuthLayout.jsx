import WhatsAppLogo from '../common/WhatsAppLogo'

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="auth-bg flex min-h-screen items-center justify-center px-4 py-10">
      <section className="w-full max-w-[440px] rounded-2xl bg-white p-7 shadow-xl sm:p-10">
        <div className="mb-7 flex items-center justify-center gap-2.5 text-[#00a884]">
          <WhatsAppLogo size={36} />
          <span className="text-2xl font-semibold tracking-tight">WhatsApp Clone</span>
        </div>
        <h1 className="text-center text-2xl font-semibold text-[#111b21]">{title}</h1>
        <p className="mt-2 text-center text-sm text-[#667781]">{subtitle}</p>
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-[#667781]">{footer}</div>}
      </section>
    </main>
  )
}
