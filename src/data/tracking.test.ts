// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { initTracking, isContactHref, trackContact, trackLead } from "./tracking";

const NO_IDS = { ga4: "", metaPixel: "", clarity: "" };

afterEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  const w = window as unknown as Record<string, unknown>;
  delete w.gtag;
  delete w.fbq;
  delete w.clarity;
  delete w.dataLayer;
});

describe("isContactHref", () => {
  it.each(["https://wa.me/5493795300020?text=hola", "https://api.whatsapp.com/send?phone=1", "tel:+5493795300020"])(
    "reconoce %s como contacto",
    (href) => expect(isContactHref(href)).toBe(true)
  );

  it.each(["https://maps.google.com/?q=x", "#vehiculos", "mailto:info@verdun.com.ar", ""])(
    "no cuenta %s como contacto",
    (href) => expect(isContactHref(href)).toBe(false)
  );
});

describe("initTracking", () => {
  it("no carga ningún script sin IDs", () => {
    initTracking(NO_IDS);
    expect(document.querySelectorAll("script")).toHaveLength(0);
  });

  it("carga Google Analytics con su ID", () => {
    initTracking({ ...NO_IDS, ga4: "G-TEST" });
    const sources = [...document.querySelectorAll("script")].map((s) => s.src);
    expect(sources.some((src) => src.includes("googletagmanager.com/gtag/js?id=G-TEST"))).toBe(true);
  });

  it("carga el píxel de Meta y Clarity con sus IDs", () => {
    initTracking({ ga4: "", metaPixel: "123", clarity: "abc" });
    const sources = [...document.querySelectorAll("script")].map((s) => s.src);
    expect(sources.some((src) => src.includes("connect.facebook.net"))).toBe(true);
    expect(sources.some((src) => src.includes("clarity.ms/tag/abc"))).toBe(true);
  });

  it("cuenta un toque en un link de WhatsApp como contacto", () => {
    initTracking({ ...NO_IDS, ga4: "G-TEST" });
    const gtag = vi.fn();
    (window as unknown as { gtag: typeof gtag }).gtag = gtag;
    document.body.innerHTML = '<a href="https://wa.me/549"><span id="t">WhatsApp</span></a>';
    document.getElementById("t")!.click();
    expect(gtag).toHaveBeenCalledWith("event", "contact");
  });
});

describe("eventos", () => {
  it("trackLead y trackContact no fallan sin herramientas cargadas", () => {
    expect(() => trackLead("visita")).not.toThrow();
    expect(() => trackContact()).not.toThrow();
  });

  it("trackLead avisa a Google y a Meta con el formulario", () => {
    const gtag = vi.fn();
    const fbq = vi.fn();
    Object.assign(window, { gtag, fbq });
    trackLead("tasacion");
    expect(gtag).toHaveBeenCalledWith("event", "generate_lead", { form: "tasacion" });
    expect(fbq).toHaveBeenCalledWith("track", "Lead", { content_name: "tasacion" });
  });
});
