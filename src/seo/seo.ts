/**
 * SEO de las fichas de autos: título, descripción, vista previa para compartir y datos para Google.
 * Sin dependencias del navegador: lo usan las funciones de Vercel en /api.
 */
import { formatKm, type Car } from "../data/cars";

/**
 * Dirección oficial del sitio. Al conectar verdun.com.ar, cambiarla acá, en index.html
 * (canonical, og:url, og:image, JSON-LD) y en public/robots.txt.
 */
export const SITE_URL = "https://verdum-electro-motors-web.vercel.app";

const DEALER = "Verdun Automotores";

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const escapeXml = escapeHtml;

/** JSON seguro dentro de <script>: un "</script>" en un dato no puede cerrar la etiqueta. */
const scriptJson = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

const absolute = (url: string, siteUrl: string) => new URL(url, `${siteUrl}/`).toString();

export const carUrl = (slug: string, siteUrl: string) =>
  `${siteUrl}/auto/${encodeURIComponent(slug)}`;

const known = (value: string | null | undefined) =>
  value && value !== "Consultar" ? value : null;

export function carSeo(car: Car, siteUrl: string) {
  const headline = [car.year ? `${car.title} ${car.year}` : car.title, car.km != null ? formatKm(car.km) : null]
    .filter(Boolean)
    .join(" · ");
  const specs = [car.condition, known(car.transmission), known(car.fuel), known(car.body)].filter(Boolean);
  const description = `${headline}${specs.length ? ` · ${specs.join(" · ")}` : ""}. ${
    car.price != null ? car.priceLabel : "Consultá precio y financiación"
  } en ${DEALER}, Av. Chacabuco 1725, Corrientes.`;
  const url = carUrl(car.slug, siteUrl);
  const image = absolute(car.image, siteUrl);

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Car",
    name: car.title,
    url,
    image: car.photos.length ? car.photos.map((photo) => absolute(photo, siteUrl)) : [image],
    brand: { "@type": "Brand", name: car.brand },
    model: car.model || undefined,
    vehicleModelDate: car.year ? String(car.year) : undefined,
    mileageFromOdometer:
      car.km != null ? { "@type": "QuantitativeValue", value: car.km, unitCode: "KMT" } : undefined,
    vehicleTransmission: known(car.transmission) ?? undefined,
    fuelType: known(car.fuel) ?? undefined,
    bodyType: known(car.body) ?? undefined,
    color: known(car.color) ?? undefined,
    itemCondition:
      car.condition === "0KM" ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
    offers:
      car.price != null
        ? {
            "@type": "Offer",
            price: car.price,
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
            url,
            seller: { "@type": "AutoDealer", name: DEALER },
          }
        : undefined,
  };

  return { title: `${headline} — ${DEALER}`, description, url, image, jsonLd };
}

/** Reemplaza el contenido de una etiqueta del head; si no la encuentra, deja el HTML igual. */
const setAttr = (html: string, pattern: RegExp, tag: string) => html.replace(pattern, tag);

export function injectCarHead(html: string, car: Car, siteUrl: string): string {
  const seo = carSeo(car, siteUrl);
  const title = escapeHtml(seo.title);
  const description = escapeHtml(seo.description);
  const url = escapeHtml(seo.url);
  const image = escapeHtml(seo.image);

  let out = html;
  out = setAttr(out, /<title>[\s\S]*?<\/title>/, `<title>${title}</title>`);
  out = setAttr(out, /<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${description}" />`);
  out = setAttr(out, /<link\s+rel="canonical"[\s\S]*?\/>/, `<link rel="canonical" href="${url}" />`);
  out = setAttr(out, /<meta\s+property="og:type"[\s\S]*?\/>/, `<meta property="og:type" content="product" />`);
  out = setAttr(out, /<meta\s+property="og:title"[\s\S]*?\/>/, `<meta property="og:title" content="${title}" />`);
  out = setAttr(
    out,
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${description}" />`
  );
  out = setAttr(out, /<meta\s+property="og:url"[\s\S]*?\/>/, `<meta property="og:url" content="${url}" />`);
  out = setAttr(out, /<meta\s+property="og:image"[\s\S]*?\/>/, `<meta property="og:image" content="${image}" />`);
  out = setAttr(
    out,
    /<meta\s+property="og:image:alt"[\s\S]*?\/>/,
    `<meta property="og:image:alt" content="${escapeHtml(car.title)}" />`
  );

  return out.replace(
    /<\/head>/,
    `<script type="application/ld+json">${scriptJson(seo.jsonLd)}</script>\n  </head>`
  );
}

export function buildSitemap(cars: Car[], siteUrl: string): string {
  const urls = [`${siteUrl}/`, ...cars.map((car) => carUrl(car.slug, siteUrl))];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((loc) => `  <url><loc>${escapeXml(loc)}</loc></url>`),
    "</urlset>",
    "",
  ].join("\n");
}
