/**
 * Guarda cada contacto de la web en la planilla de Google (ver docs/contactos-setup.md).
 * Nunca espera ni lanza errores: el paso a WhatsApp no puede depender de Google.
 */

export type LeadForm = "visita" | "tasacion" | "novedades";

export type Lead = {
  form: LeadForm;
  name?: string;
  phone?: string;
  email?: string;
  detail?: string;
  when?: string;
  /** Campo trampa: invisible para las personas; si llega con algo, lo completó un bot. */
  website?: string;
};

/** URL de la aplicación web de Apps Script (termina en /exec). Vacía = no se envía nada. */
export const LEADS_ENDPOINT = "";

const MAX_LENGTH = 500;

const clip = (value: string | undefined) => (value ?? "").trim().slice(0, MAX_LENGTH);

export function buildLeadPayload(
  lead: Lead,
  location: { search: string; href: string }
): Record<string, string> {
  const params = new URLSearchParams(location.search);
  const origin = ["utm_source", "utm_campaign"]
    .map((key) => params.get(key)?.trim())
    .filter(Boolean)
    .join(" / ");

  return {
    form: lead.form,
    name: clip(lead.name),
    phone: clip(lead.phone),
    email: clip(lead.email),
    detail: clip(lead.detail),
    when: clip(lead.when),
    origin: clip(origin) || "directo",
    page: clip(location.href),
    website: clip(lead.website),
  };
}

/** Lee el campo trampa de un formulario (ver HoneypotField). */
export const honeypotValue = (form: HTMLFormElement): string =>
  (form.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "";

export function sendLead(lead: Lead, endpoint: string = LEADS_ENDPOINT): void {
  if (!endpoint) return;

  try {
    const body = JSON.stringify(buildLeadPayload(lead, window.location));
    // text/plain evita el pedido previo de CORS, que Apps Script no responde.
    const blob = new Blob([body], { type: "text/plain;charset=utf-8" });

    let queued = false;
    try {
      queued = navigator.sendBeacon?.(endpoint, blob) ?? false;
    } catch {
      queued = false;
    }

    if (!queued) {
      void fetch(endpoint, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body,
      }).catch(() => undefined);
    }
  } catch {
    // Un contacto que no se pudo guardar no debe frenar al cliente.
  }
}
