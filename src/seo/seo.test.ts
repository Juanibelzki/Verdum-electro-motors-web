import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Car } from "../data/cars";
import { buildSitemap, carSeo, injectCarHead } from "./seo";

const SITE = "https://verdun.example";

const car = {
  id: "1",
  slug: "toyota-corolla-xei",
  title: "Toyota Corolla XEi",
  brand: "Toyota",
  model: "Corolla",
  year: 2020,
  km: 60000,
  transmission: "Automática",
  fuel: "Nafta",
  body: "Sedán",
  condition: "Usado",
  price: null,
  priceLabel: "Consultar precio",
  image: "https://cdn.example/corolla.jpg",
  photos: ["https://cdn.example/corolla.jpg"],
  color: "Blanco",
} as unknown as Car;

const html = `<!doctype html><html><head>
<meta name="description" content="Genérica" />
<link rel="canonical" href="https://old.example/" />
<meta property="og:type" content="website" />
<meta property="og:title" content="Genérico" />
<meta property="og:description" content="Genérica" />
<meta property="og:url" content="https://old.example/" />
<meta property="og:image" content="https://old.example/poster.jpg" />
<title>Verdun Automotores — Autos 0KM y Usados en Corrientes</title>
</head><body><div id="root"></div></body></html>`;

describe("carSeo", () => {
  it("arma título, descripción, link y foto del auto", () => {
    const seo = carSeo(car, SITE);
    expect(seo.title).toBe("Toyota Corolla XEi 2020 · 60.000 km — Verdun Automotores");
    expect(seo.description).toContain("Automática");
    expect(seo.description).toContain("Corrientes");
    expect(seo.url).toBe("https://verdun.example/auto/toyota-corolla-xei");
    expect(seo.image).toBe("https://cdn.example/corolla.jpg");
  });

  it("convierte una foto relativa en dirección completa", () => {
    expect(carSeo({ ...car, image: "/videos/hero-poster.jpg" }, SITE).image).toBe(
      "https://verdun.example/videos/hero-poster.jpg"
    );
  });

  it("describe el auto como vehículo para Google, sin precio si no lo tiene", () => {
    const data = carSeo(car, SITE).jsonLd as Record<string, unknown>;
    expect(data["@type"]).toBe("Car");
    expect(data.brand).toEqual({ "@type": "Brand", name: "Toyota" });
    expect(data.mileageFromOdometer).toEqual({ "@type": "QuantitativeValue", value: 60000, unitCode: "KMT" });
    expect(data.vehicleModelDate).toBe("2020");
    expect(data.offers).toBeUndefined();
  });

  it("incluye el precio en dólares cuando lo tiene", () => {
    const data = carSeo({ ...car, price: 18500 }, SITE).jsonLd as { offers: Record<string, unknown> };
    expect(data.offers).toMatchObject({ "@type": "Offer", price: 18500, priceCurrency: "USD" });
  });
});

describe("injectCarHead", () => {
  const out = injectCarHead(html, car, SITE);

  it("reemplaza título, descripción, canónica y vista previa para compartir", () => {
    expect(out).toContain("<title>Toyota Corolla XEi 2020 · 60.000 km — Verdun Automotores</title>");
    expect(out).toContain('<link rel="canonical" href="https://verdun.example/auto/toyota-corolla-xei" />');
    expect(out).toContain('<meta property="og:url" content="https://verdun.example/auto/toyota-corolla-xei" />');
    expect(out).toContain('<meta property="og:image" content="https://cdn.example/corolla.jpg" />');
    expect(out).toContain('<meta property="og:type" content="product" />');
    expect(out).not.toContain("Genérica");
  });

  it("agrega los datos del vehículo antes de cerrar el head", () => {
    const match = out.match(/<script type="application\/ld\+json">(.*?)<\/script>\s*<\/head>/s);
    expect(match).not.toBeNull();
    expect(JSON.parse(match![1])["@type"]).toBe("Car");
  });

  it("escapa caracteres peligrosos del nombre del auto", () => {
    const evil = { ...car, title: 'Fiat "Uno" <script>' } as Car;
    const result = injectCarHead(html, evil, SITE);
    expect(result).not.toContain("<script>alert");
    expect(result).toContain("Fiat &quot;Uno&quot; &lt;script&gt;");
    const json = result.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1];
    expect(json).not.toContain("</script");
    expect(json).toContain("\\u003cscript");
  });
});

describe("buildSitemap", () => {
  it("lista la portada y cada auto", () => {
    const xml = buildSitemap([car, { ...car, slug: "vw-gol" } as Car], SITE);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain("<loc>https://verdun.example/</loc>");
    expect(xml).toContain("<loc>https://verdun.example/auto/toyota-corolla-xei</loc>");
    expect(xml).toContain("<loc>https://verdun.example/auto/vw-gol</loc>");
    expect(xml.match(/<url>/g)).toHaveLength(3);
  });

  it("codifica slugs con caracteres especiales", () => {
    const xml = buildSitemap([{ ...car, slug: "auto&ñ" } as Car], SITE);
    expect(xml).toContain("<loc>https://verdun.example/auto/auto%26%C3%B1</loc>");
  });
});

describe("index.html", () => {
  it("declara la concesionaria para Google con dirección, teléfono y horario", () => {
    const page = readFileSync("index.html", "utf8");
    const json = page.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1];
    expect(json).toBeDefined();
    const data = JSON.parse(json!);
    expect(data["@type"]).toBe("AutoDealer");
    expect(data.address.streetAddress).toBe("Av. Chacabuco 1725");
    expect(data.address.addressLocality).toBe("Corrientes");
    expect(data.telephone).toBe("+54 9 3795-300020");
    expect(data.openingHoursSpecification[0]).toMatchObject({ opens: "09:00", closes: "20:00" });
  });
});
