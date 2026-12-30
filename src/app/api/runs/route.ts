import { listRuns, storageMode } from "@/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const [runs, storage] = await Promise.all([listRuns(10), storageMode()]);
  return Response.json({ runs, storage }, { headers: { "Cache-Control": "no-store" } });
}
