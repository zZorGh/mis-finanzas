// Tipo de cambio oficial SUNAT (USD -> PEN), compra y venta.
// Lee el archivo público de SUNAT y lo devuelve como JSON con CORS.
// No usa secretos ni datos del usuario: solo reenvía un dato público.
// Versión 2: guarda el último valor 15 minutos en memoria, así que un abuso
// no multiplica las llamadas a SUNAT; si SUNAT falla, sirve el último valor bueno (hasta 24 h).
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
const FRESCO_MS = 15 * 60 * 1000;
const VIEJO_MS = 24 * 3600 * 1000;

type Dato = { fecha: string; compra: number; venta: number; fuente: string };
let guardado: { dato: Dato; t: number } | null = null;
let enCurso: Promise<Dato> | null = null;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    // Solo se guarda en caché lo que salió bien: un fallo pasajero de SUNAT no debe repetirse 15 minutos.
    headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": status === 200 ? "public, max-age=900" : "no-store" },
  });

const traer = async (): Promise<Dato> => {
  const r = await fetch("https://www.sunat.gob.pe/a/txt/tipoCambio.txt", {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error("SUNAT respondió HTTP " + r.status);
  const txt = (await r.text()).trim();
  // Formato esperado: dd/mm/yyyy|compra|venta|
  const m = txt.match(/^(\d{2})\/(\d{2})\/(\d{4})\|([\d.]+)\|([\d.]+)/);
  if (!m) throw new Error("formato inesperado");
  const compra = Number(m[4]);
  const venta = Number(m[5]);
  if (!(compra > 1 && compra < 20 && venta > 1 && venta < 20)) throw new Error("valores fuera de rango");
  return { fecha: `${m[3]}-${m[2]}-${m[1]}`, compra, venta, fuente: "SUNAT" };
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "GET") return json({ error: "method" }, 405);
  const ahora = Date.now();
  if (guardado && ahora - guardado.t < FRESCO_MS) return json(guardado.dato);
  try {
    enCurso ??= traer().finally(() => { enCurso = null; });
    const dato = await enCurso;
    guardado = { dato, t: Date.now() };
    return json(dato);
  } catch (e) {
    if (guardado && ahora - guardado.t < VIEJO_MS) return json(guardado.dato);
    console.error("tipo-cambio:", (e as Error).message || e);
    return json({ error: "no disponible" }, 502);
  }
});
