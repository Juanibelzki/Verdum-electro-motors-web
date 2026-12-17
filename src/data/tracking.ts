/**
 * Medición: Google Analytics 4, píxel de Meta y Microsoft Clarity.
 * Cada herramienta se carga solo si tiene ID. Los IDs son públicos (van en el HTML de cualquier sitio).
 */
import type { LeadForm } from "./leads";

export const TRACKING_IDS = { ga4: "", metaPixel: "", clarity: "" };

type Ids = typeof TRACKING_IDS;
type Tracker = (...args: unknown[]) => void;
type FbqStub = Tracker & { callMethod?: Tracker; queue: unknown[]; push: Tracker; loaded: boolean; version: string };
type TrackingWindow = Window & {
  dataLayer?: unknown[];
  gtag?: Tracker;
  fbq?: FbqStub;
  _fbq?: FbqStub;
  clarity?: Tracker & { q?: unknown[] };
};

const win = () => window as TrackingWindow;

const loadScript = (src: string) => {
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
};

export function isContactHref(href: string): boolean {
  return /^(https:\/\/(wa\.me|api\.whatsapp\.com)\/|tel:)/i.test(href);
}

/** Nunca lanza: la medición no puede romper un clic ni un formulario. */
const safely = (run: () => void) => {
  try {
    run();
  } catch {
    // sin medición, pero la web sigue funcionando
  }
};

export function trackLead(form: LeadForm): void {
  safely(() => {
    win().gtag?.("event", "generate_lead", { form });
    win().fbq?.("track", "Lead", { content_name: form });
  });
}

export function trackContact(): void {
  safely(() => {
    win().gtag?.("event", "contact");
    win().fbq?.("track", "Contact");
  });
}

let listening = false;

export function initTracking(ids: Ids = TRACKING_IDS): void {
  safely(() => {
    const w = win();

    if (ids.ga4) {
      w.dataLayer = w.dataLayer || [];
      // gtag necesita el objeto `arguments`, no un array.
      w.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer!.push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", ids.ga4);
      loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ids.ga4)}`);
    }

    if (ids.metaPixel && !w.fbq) {
      const fbq = function (...args: unknown[]) {
        if (fbq.callMethod) fbq.callMethod(...args);
        else fbq.queue.push(args);
      } as FbqStub;
      fbq.push = fbq;
      fbq.loaded = true;
      fbq.version = "2.0";
      fbq.queue = [];
      w.fbq = fbq;
      w._fbq = fbq;
      loadScript("https://connect.facebook.net/en_US/fbevents.js");
      fbq("init", ids.metaPixel);
      fbq("track", "PageView");
    }

    if (ids.clarity) {
      const clarity = (w.clarity ||= Object.assign(
        (...args: unknown[]) => {
          (clarity.q ||= []).push(args);
        },
        { q: [] as unknown[] }
      ));
      loadScript(`https://www.clarity.ms/tag/${encodeURIComponent(ids.clarity)}`);
    }

    if (!listening) {
      listening = true;
      document.addEventListener(
        "click",
        (event) => {
          const link = (event.target as Element | null)?.closest?.("a[href]");
          if (link && isContactHref(link.getAttribute("href") ?? "")) trackContact();
        },
        true
      );
    }
  });
}
