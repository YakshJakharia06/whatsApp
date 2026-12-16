import WhatsAppLogo from '../common/WhatsAppLogo'

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="auth-bg flex min-h-[100dvh] items-center justify-center px-3 py-6 sm:px-4 sm:py-10">
      <section className="w-full max-w-[440px] rounded-2xl bg-white p-5 shadow-xl sm:p-10">
        <div className="mb-6 flex items-center justify-center gap-2.5 text-[#00a884] sm:mb-7">
          <WhatsAppLogo size={36} />
          <span className="text-xl font-semibold tracking-tight sm:text-2xl">WhatsApp Clone</span>
        </div>
        <h1 className="text-center text-xl font-semibold text-[#111b21] sm:text-2xl">{title}</h1>
        <p className="mt-2 text-center text-sm text-[#667781]">{subtitle}</p>
        <div className="mt-6 sm:mt-8">{children}</div>
        {footer && <div className="mt-6 text-center text-sm text-[#667781]">{footer}</div>}
      </section>
    </main>
  )
}
