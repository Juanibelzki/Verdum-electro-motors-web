import { useCallback, useEffect, useState } from "react";
import type { Car } from "./cars";
import { fetchVehicles, type VehicleCategory, type VehiclesResult } from "./vehicles";

type VehiclesState = {
  loading: boolean;
  error: string | null;
  cars: Car[];
  featured: Car | null;
  categories: VehicleCategory[];
};

let cache: VehiclesResult | null = null;
let inFlight: Promise<VehiclesResult> | null = null;

const emptyState: VehiclesState = {
  loading: true,
  error: null,
  cars: [],
  featured: null,
  categories: [],
};

export function useVehicles() {
  const [state, setState] = useState<VehiclesState>(() =>
    cache
      ? {
          loading: false,
          error: null,
          cars: cache.cars,
          featured: cache.featured,
          categories: cache.categories,
        }
      : emptyState
  );

  const load = useCallback(async (force = false) => {
    if (!force && cache) {
      setState({
        loading: false,
        error: null,
        cars: cache.cars,
        featured: cache.featured,
        categories: cache.categories,
      });
      return;
    }

    setState((current) => ({ ...current, loading: true, error: null }));

    // Un reintento no reutiliza una carga vieja que quizás va a fallar.
    if (force || !inFlight) {
      const next = fetchVehicles();
      inFlight = next;
      next
        .then((result) => {
          if (inFlight === next) cache = result;
        })
        .catch(() => undefined)
        .finally(() => {
          if (inFlight === next) inFlight = null;
        });
    }
    const request = inFlight as Promise<VehiclesResult>;

    try {
      const result = await request;
      // Si mientras tanto arrancó otra carga, esta respuesta quedó vieja.
      if (inFlight !== null && inFlight !== request) return;
      setState({
        loading: false,
        error: null,
        cars: result.cars,
        featured: result.featured,
        categories: result.categories,
      });
    } catch {
      if (inFlight !== null && inFlight !== request) return;
      setState({
        loading: false,
        error:
          "No pudimos cargar el stock en vivo. Escribinos por WhatsApp y te pasamos la lista actualizada.",
        cars: [],
        featured: null,
        categories: [],
      });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const reload = useCallback(() => {
    cache = null;
    void load(true);
  }, [load]);

  return { ...state, reload };
}
