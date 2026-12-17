// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildLeadPayload, sendLead, type Lead } from "./leads";

const lead: Lead = { form: "visita", name: "Ana", phone: "3794 123456", email: "ana@mail.com" };
const href = "https://verdun.com.ar/?utm_source=ig&utm_campaign=dic";

describe("buildLeadPayload", () => {
  it("guarda la campaña de origen, la página y el campo trampa vacío", () => {
    const payload = buildLeadPayload(lead, { search: "?utm_source=ig&utm_campaign=dic", href });
    expect(payload.origin).toBe("ig / dic");
    expect(payload.page).toBe(href);
    expect(payload.website).toBe("");
    expect(payload.form).toBe("visita");
    expect(payload.name).toBe("Ana");
  });

  it("pasa el campo trampa tal como lo completó quien envió el formulario", () => {
    const payload = buildLeadPayload({ ...lead, website: "spam.com" }, { search: "", href: "h" });
    expect(payload.website).toBe("spam.com");
  });

  it("marca como directo una visita sin campaña", () => {
    expect(buildLeadPayload(lead, { search: "", href: "https://x/" }).origin).toBe("directo");
  });

  it("corta los textos a 500 caracteres", () => {
    const payload = buildLeadPayload({ ...lead, detail: "a".repeat(800) }, { search: "", href: "h" });
    expect(payload.detail).toHaveLength(500);
  });
});

describe("sendLead", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("no envía nada si la URL del script no está configurada", () => {
    const sendBeacon = vi.fn(() => true);
    vi.stubGlobal("navigator", { sendBeacon });
    sendLead(lead, "");
    expect(sendBeacon).not.toHaveBeenCalled();
  });

  it("envía el contacto como texto plano con sendBeacon", async () => {
    const sendBeacon = vi.fn((_url: string, _body: Blob) => true);
    vi.stubGlobal("navigator", { sendBeacon });
    sendLead(lead, "https://x");
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    const [url, body] = sendBeacon.mock.calls[0];
    expect(url).toBe("https://x");
    expect(body.type).toContain("text/plain");
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(body);
    });
    expect(JSON.parse(text).name).toBe("Ana");
  });

  it("usa fetch si sendBeacon no acepta el envío", () => {
    vi.stubGlobal("navigator", { sendBeacon: () => false });
    const fetchMock = vi.fn(() => Promise.resolve(new Response()));
    vi.stubGlobal("fetch", fetchMock);
    sendLead(lead, "https://x");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://x",
      expect.objectContaining({ method: "POST", mode: "no-cors", keepalive: true })
    );
  });

  it("nunca lanza un error aunque fallen sendBeacon y fetch", () => {
    vi.stubGlobal("navigator", {
      sendBeacon: () => {
        throw new Error("blocked");
      },
    });
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
    expect(() => sendLead(lead, "https://x")).not.toThrow();
  });
});
