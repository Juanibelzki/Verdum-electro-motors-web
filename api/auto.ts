/**
 * /auto/:slug — sirve la misma página de la web, pero con el título, la descripción, la foto y los
 * datos del auto en el <head>, para que Google y WhatsApp/Instagram los vean sin ejecutar JavaScript.
 */
import { fetchVehicles } from "../src/data/vehicles";
import { SITE_URL, injectCarHead } from "../src/seo/seo";

export const config = { runtime: "edge" };

const HTML_HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  // 5 minutos en la CDN de Vercel; mientras se renueva, sigue sirviendo la copia anterior.
  "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=86400",
};

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const slug = url.searchParams.get("slug") ?? "";

  // La cookie viaja para que funcione también en las vistas previas protegidas de Vercel.
  const page = await fetch(new URL("/index.html", url), {
    headers: { cookie: request.headers.get("cookie") ?? "" },
  });
  if (!page.ok) return page;
  const html = await page.text();

  try {
    const { cars } = await fetchVehicles();
    const car = cars.find((item) => item.slug === slug);
    // Auto que ya no está publicado: la web vuelve a la portada y Google lo da de baja.
    if (!car) return new Response(html, { status: 404, headers: HTML_HEADERS });
    return new Response(injectCarHead(html, car, SITE_URL), { headers: HTML_HEADERS });
  } catch {
    // Si Supabase no responde, la ficha igual carga (sin los datos para Google).
    return new Response(html, { headers: { ...HTML_HEADERS, "Cache-Control": "no-store" } });
  }
}
