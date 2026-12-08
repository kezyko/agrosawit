import {
  WHATSAPP_FLOATING_MESSAGE,
  buildWhatsAppUrl,
} from "@/data/agrosawit";

export function FloatingWhatsApp() {
  const href = buildWhatsAppUrl(WHATSAPP_FLOATING_MESSAGE);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Konsultasi AGROSAWIT via WhatsApp"
      className="fixed right-4 bottom-5 z-40 inline-flex min-h-[50px] min-w-[50px] items-center justify-center gap-2.5 rounded-full bg-[#0F6A2E] px-3.5 py-3 text-xs font-semibold text-white shadow-[0_10px_28px_rgba(11,12,10,0.35)] ring-1 ring-white/15 transition-all hover:bg-[#0B5324] active:scale-[0.98] focus-visible:outline-[#FDE08B] sm:right-6 sm:bottom-6 sm:px-5"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5 shrink-0 fill-current"
        aria-hidden="true"
      >
        <path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.59 5.95L0 24l6.33-1.66a11.86 11.86 0 0 0 5.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42Zm-8.46 18.3h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.24-.38a9.84 9.84 0 0 1-1.51-5.24c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88Zm5.42-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
      </svg>
      <span className="hidden sm:inline">Chat WhatsApp</span>
    </a>
  );
}
