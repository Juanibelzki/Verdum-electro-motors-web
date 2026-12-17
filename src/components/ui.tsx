import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ChristmasHat } from "../christmas/ChristmasTheme";
import { cn } from "../utils/cn";
import { Star, X } from "./Icons";

/**
 * Plays a muted background video. If the browser blocks autoplay (iOS low power mode,
 * data saver), it tries again on the visitor's first tap, click or key press.
 */
export function playVideo(video: HTMLVideoElement) {
  video.dataset.wantPlay = "1";
  void video.play().catch(() => {
    const retry = () => {
      if (video.isConnected && video.dataset.wantPlay === "1" && video.paused) {
        void video.play().catch(() => undefined);
      }
    };
    for (const type of ["pointerdown", "touchend", "keydown"]) {
      document.addEventListener(type, retry, { once: true, capture: true, passive: true });
    }
  });
}

/** Pauses on purpose, so a pending retry from playVideo does not restart it. */
export function pauseVideo(video: HTMLVideoElement) {
  video.dataset.wantPlay = "0";
  video.pause();
}

/** True while the element is on screen and the tab is visible: lets videos stop decoding off screen. */
export function useInView(ref: RefObject<Element | null>): boolean {
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);

  useEffect(() => {
    const update = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  return onScreen && tabVisible;
}

/** Campo trampa: invisible y fuera del tabulado; solo lo completan los bots. */
export function HoneypotField() {
  return (
    <input
      type="text"
      name="website"
      tabIndex={-1}
      autoComplete="off"
      aria-hidden="true"
      defaultValue=""
      className="pointer-events-none absolute -left-[9999px] h-px w-px opacity-0"
    />
  );
}

export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      node.classList.add("is-visible");
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            node.classList.add("is-visible");
            observer.unobserve(node);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={cn("reveal", className)} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

export function Eyebrow({
  children,
  light = false,
  className,
}: {
  children: ReactNode;
  light?: boolean;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "text-[12px] font-bold uppercase tracking-[0.1em]",
        light ? "text-cream/55" : "text-muted",
        className
      )}
    >
      {children}
    </p>
  );
}

export function Stars({ className, size = "h-3.5 w-3.5" }: { className?: string; size?: string }) {
  return (
    <div className={cn("flex items-center gap-0.5 text-forest", className)} aria-label="5 de 5 estrellas">
      {Array.from({ length: 5 }).map((_, index) => (
        <Star key={index} className={size} />
      ))}
    </div>
  );
}

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <a
      href="#top"
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label="Verdun Automotores, ir al inicio"
    >
      <span
        className={cn(
          "relative grid h-9 w-9 place-items-center rounded-full transition-transform duration-300 group-hover:rotate-[-8deg]",
          light ? "bg-lime text-ink" : "bg-ink text-lime"
        )}
      >
        <img
          src="/logo-verdun.png"
          alt=""
          aria-hidden="true"
          className="h-10 w-10 object-contain"
          draggable={false}
        />
        <ChristmasHat />
      </span>
      <span className="flex flex-col justify-center leading-none">
        <span
          className={cn(
            "text-[16px] font-extrabold uppercase leading-none tracking-[0.1em]",
            light ? "text-cream" : "text-ink"
          )}
        >
          Verdun
        </span>
        <span
          className={cn(
            "mt-1 text-[10.5px] font-semibold uppercase leading-none tracking-[0.1em]",
            light ? "text-cream/45" : "text-muted"
          )}
        >
          Automotores
        </span>
      </span>
    </a>
  );
}

export function Modal({
  open,
  onClose,
  children,
  label,
  className,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
  className?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="animate-overlay absolute inset-0 bg-ink/65 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cn(
          "animate-panel relative z-10 flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-[2rem] border border-line/70 bg-paper shadow-[0_40px_120px_-20px_rgba(10,20,16,0.55)] sm:max-h-[90vh] sm:max-w-3xl sm:rounded-[2rem]",
          className
        )}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-4 top-4 z-20 grid h-10 w-10 place-items-center rounded-full border border-line/60 bg-paper/90 text-ink backdrop-blur transition hover:bg-ink hover:text-cream"
        >
          <X className="h-4 w-4" />
        </button>
        {children}
      </div>
    </div>,
    document.body
  );
}


