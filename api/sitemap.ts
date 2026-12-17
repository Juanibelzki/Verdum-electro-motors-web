/** /sitemap.xml — la portada y todos los autos publicados, siempre al día con Supabase. */
import { fetchVehicles } from "../src/data/vehicles";
import { SITE_URL, buildSitemap } from "../src/seo/seo";

export const config = { runtime: "edge" };

export default async function handler(): Promise<Response> {
  try {
    const { cars } = await fetchVehicles();
    return new Response(buildSitemap(cars, SITE_URL), {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return new Response(buildSitemap([], SITE_URL), {
      status: 503,
      headers: { "Content-Type": "application/xml; charset=utf-8", "Retry-After": "600" },
    });
  }
}
