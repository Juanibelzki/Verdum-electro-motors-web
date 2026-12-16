import { SUPABASE_URL, supabaseHeaders } from "./supabase";

// Cada auto tiene su link: /auto/<slug> (vercel.json lo sirve con index.html).
export const carSlugFromPath = () => {
  const match = /^\/auto\/([^/]+)\/?$/.exec(window.location.pathname);
  return match ? decodeURIComponent(match[1]) : "";
};

/** Registra un clic en WhatsApp. Nunca frena ni rompe el clic si falla. */
export function trackConsulta(origen: string) {
  try {
    void fetch(`${SUPABASE_URL}/rest/v1/consultas`, {
      method: "POST",
      headers: supabaseHeaders({
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      }),
      body: JSON.stringify({
        origen: origen.slice(0, 40),
        auto_slug: carSlugFromPath().slice(0, 120) || null,
      }),
      // Sigue enviándose aunque la pestaña pase a WhatsApp.
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Sin estadística, pero el cliente igual llega a WhatsApp.
  }
}

/** Cuenta los clics en cualquier link a wa.me del sitio. */
export function trackWhatsappLinks() {
  const onClick = (event: MouseEvent) => {
    const link = (event.target as Element | null)?.closest?.(
      'a[href*="wa.me"]'
    );
    if (!link) return;
    const section = link.closest("section[id], footer, header, [role=dialog]");
    trackConsulta(
      carSlugFromPath()
        ? "ficha-auto"
        : section?.id || section?.tagName.toLowerCase() || "sitio"
    );
  };
  document.addEventListener("click", onClick, true);
  return () => document.removeEventListener("click", onClick, true);
}
