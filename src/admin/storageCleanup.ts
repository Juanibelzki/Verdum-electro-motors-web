import { clearSession, getAuthHeaders } from "../data/auth";
import { deleteFromStorage } from "../data/storage";
import { SUPABASE_URL } from "../data/supabase";

const BUCKET = "stock-photos";
const VEHICLES_FOLDER = "vehicles";
const LIST_PAGE = 1000;
const DELETE_BATCH = 100;
/** Archivos más nuevos que esto pueden ser de un alta que se está guardando. */
const GRACE_MS = 60 * 60 * 1000;

export type OrphanFile = {
  path: string;
  size: number;
  /** true si el auto de la carpeta ya no existe; false si es una foto quitada. */
  deletedVehicle: boolean;
};

export type OrphanScan = {
  files: OrphanFile[];
  folders: number;
  bytes: number;
};

type StorageItem = {
  name: string;
  id: string | null;
  created_at?: string | null;
  metadata?: { size?: number } | null;
};

const authedJson = async <T>(url: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(url, {
    ...init,
    headers: await getAuthHeaders({
      Accept: "application/json",
      "Content-Type": "application/json",
    }),
    cache: "no-store",
  });

  if (response.status === 401) {
    clearSession();
    throw new Error("Sesión vencida. Volvé a iniciar sesión.");
  }
  if (!response.ok) {
    throw new Error(`Supabase respondió ${response.status}`);
  }
  return (await response.json()) as T;
};

async function listFolder(prefix: string): Promise<StorageItem[]> {
  const items: StorageItem[] = [];
  for (let offset = 0; ; offset += LIST_PAGE) {
    const page = await authedJson<StorageItem[]>(
      `${SUPABASE_URL}/storage/v1/object/list/${BUCKET}`,
      {
        method: "POST",
        body: JSON.stringify({
          prefix,
          limit: LIST_PAGE,
          offset,
          sortBy: { column: "name", order: "asc" },
        }),
      }
    );
    items.push(...page);
    if (page.length < LIST_PAGE) return items;
  }
}

/**
 * Busca fotos de vehículos en Storage que no están usadas en ningún lado
 * (ni en photos ni en admin_content): restos de autos borrados o fotos
 * quitadas. Ignora las subidas en la última hora por si hay un guardado en curso.
 */
export async function findOrphanFiles(): Promise<OrphanScan> {
  const [vehicles, content] = await Promise.all([
    authedJson<Array<{ id: string; photos: Array<{ url: string }> | null }>>(
      `${SUPABASE_URL}/rest/v1/vehicles?select=id,photos(url)`
    ),
    authedJson<Array<{ data: unknown }>>(
      `${SUPABASE_URL}/rest/v1/admin_content?select=data`
    ),
  ]);

  const vehicleIds = new Set(vehicles.map((vehicle) => vehicle.id));
  const references = [
    ...vehicles.flatMap((vehicle) => (vehicle.photos ?? []).map((photo) => photo.url)),
    ...content.map((row) => JSON.stringify(row.data ?? null)),
  ].join("\n");

  const folders = (await listFolder(VEHICLES_FOLDER)).filter(
    (item) => item.id === null && item.name
  );

  const cutoff = Date.now() - GRACE_MS;
  const files: OrphanFile[] = [];
  const usedFolders = new Set<string>();

  const listings: Array<{ folder: StorageItem; items: StorageItem[] }> = [];
  for (let index = 0; index < folders.length; index += 8) {
    const chunk = folders.slice(index, index + 8);
    listings.push(
      ...(await Promise.all(
        chunk.map(async (folder) => ({
          folder,
          items: await listFolder(`${VEHICLES_FOLDER}/${folder.name}`),
        }))
      ))
    );
  }

  for (const { folder, items } of listings) {
    const prefix = `${VEHICLES_FOLDER}/${folder.name}`;
    for (const item of items) {
      if (item.id === null) continue;
      const path = `${prefix}/${item.name}`;
      const created = item.created_at ? Date.parse(item.created_at) : NaN;
      if (!Number.isFinite(created) || created > cutoff) continue;
      if (references.includes(path)) continue;
      files.push({
        path,
        size: Number(item.metadata?.size) || 0,
        deletedVehicle: !vehicleIds.has(folder.name),
      });
      usedFolders.add(folder.name);
    }
  }

  return {
    files,
    folders: usedFolders.size,
    bytes: files.reduce((sum, file) => sum + file.size, 0),
  };
}

/** Borra los archivos en tandas. Devuelve cuántos se borraron. */
export async function deleteOrphanFiles(
  files: OrphanFile[],
  onProgress?: (done: number) => void
): Promise<number> {
  let done = 0;
  for (let index = 0; index < files.length; index += DELETE_BATCH) {
    const batch = files.slice(index, index + DELETE_BATCH).map((file) => file.path);
    await deleteFromStorage(BUCKET, batch);
    done += batch.length;
    onProgress?.(done);
  }
  return done;
}

export const formatMegabytes = (bytes: number) =>
  `${(bytes / 1_000_000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} MB`;
