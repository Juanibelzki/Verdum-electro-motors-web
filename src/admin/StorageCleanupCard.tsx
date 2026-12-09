import { useState } from "react";
import { AlertTriangle, Check, RefreshCw } from "../components/Icons";
import {
  deleteOrphanFiles,
  findOrphanFiles,
  formatMegabytes,
  type OrphanScan,
} from "./storageCleanup";

type Status = { tone: "ok" | "error"; text: string } | null;

export default function StorageCleanupCard() {
  const [scan, setScan] = useState<OrphanScan | null>(null);
  const [busy, setBusy] = useState<"scan" | "delete" | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<Status>(null);

  const deletedCount =
    scan?.files.filter((file) => file.deletedVehicle).length ?? 0;

  const handleScan = async () => {
    setBusy("scan");
    setConfirming(false);
    setStatus(null);
    setScan(null);
    try {
      setScan(await findOrphanFiles());
    } catch (cause) {
      setStatus({
        tone: "error",
        text: cause instanceof Error ? cause.message : "No se pudo revisar Storage.",
      });
    } finally {
      setBusy(null);
    }
  };

  const [confirming, setConfirming] = useState(false);

  const handleDelete = async () => {
    if (!scan || scan.files.length === 0) return;
    setConfirming(false);
    setBusy("delete");
    setProgress(0);
    setStatus(null);
    try {
      const deleted = await deleteOrphanFiles(scan.files, setProgress);
      setStatus({
        tone: "ok",
        text: `Listo: se borraron ${deleted} archivos y se liberaron ${formatMegabytes(
          scan.bytes
        )}.`,
      });
      setScan(null);
    } catch (cause) {
      setStatus({
        tone: "error",
        text: `${
          cause instanceof Error ? cause.message : "No se pudieron borrar los archivos."
        } Volvé a buscar para ver qué quedó.`,
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="rounded-2xl border border-line bg-paper p-5 shadow-[0_30px_70px_-65px_rgba(20,36,30,0.9)] sm:p-6">
      <h3 className="text-[16px] font-extrabold tracking-[-0.025em] text-ink">
        Archivos sin uso
      </h3>
      <p className="mt-1.5 max-w-[620px] text-[12px] leading-relaxed text-muted">
        Fotos que quedaron en Storage sin usarse: de autos borrados o que se
        quitaron de una ficha. No se ven en el sitio, pero ocupan espacio del
        plan de Supabase.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleScan}
          disabled={busy !== null}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2.5 text-[12px] font-semibold text-ink transition hover:border-ink/25 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw className={busy === "scan" ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
          {busy === "scan" ? "Buscando..." : "Buscar archivos sin uso"}
        </button>

        {scan && scan.files.length > 0 && !confirming && (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={busy !== null}
            className="inline-flex items-center gap-2 rounded-full bg-red-700 px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy === "delete"
              ? `Borrando ${progress} de ${scan.files.length}...`
              : `Borrar ${scan.files.length} archivos (${formatMegabytes(scan.bytes)})`}
          </button>
        )}
      </div>

      {scan && scan.files.length > 0 && confirming && (
        <div
          role="alertdialog"
          aria-label="Confirmar borrado"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[11.5px] leading-relaxed text-red-900"
        >
          <p>
            Se van a borrar <strong>{scan.files.length} archivos</strong> (
            {formatMegabytes(scan.bytes)}). Esto es permanente y no se puede
            deshacer.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-full bg-red-700 px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-red-800"
            >
              Sí, borrar definitivamente
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-full border border-line bg-paper px-4 py-2 text-[12px] font-semibold text-ink transition hover:border-ink/25"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {scan && scan.files.length === 0 && (
        <p className="mt-4 flex items-center gap-2 text-[12px] text-moss">
          <Check className="h-4 w-4" />
          No hay archivos sin uso. Storage está limpio.
        </p>
      )}

      {scan && scan.files.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3 text-[11.5px] leading-relaxed text-amber-900">
          <p className="flex gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {scan.files.length} archivos ({formatMegabytes(scan.bytes)}) en{" "}
              {scan.folders} carpetas
              {deletedCount > 0 && deletedCount < scan.files.length
                ? ` (${deletedCount} de autos borrados, ${
                    scan.files.length - deletedCount
                  } fotos quitadas)`
                : deletedCount === scan.files.length
                  ? " de autos borrados"
                  : " de fotos quitadas de una ficha"}
              . Ninguno está usado en el sitio ni en el admin.
            </span>
          </p>
          <details className="mt-2">
            <summary className="cursor-pointer font-semibold">Ver archivos</summary>
            <ul className="mt-2 max-h-48 overflow-auto font-mono text-[10px]">
              {scan.files.map((file) => (
                <li key={file.path}>
                  {file.path} · {formatMegabytes(file.size)}
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}

      {status && (
        <p
          role="status"
          className={
            status.tone === "ok"
              ? "mt-4 rounded-xl border border-forest/20 bg-forest/5 px-4 py-3 text-[11.5px] text-moss"
              : "mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[11.5px] text-red-800"
          }
        >
          {status.text}
        </p>
      )}
    </section>
  );
}
