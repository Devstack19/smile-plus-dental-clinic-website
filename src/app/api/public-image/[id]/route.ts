import { z } from "zod";
import { sql } from "@/lib/db";
import { readFile } from "@/lib/files";
export const dynamic = "force-dynamic";
/** Serves only published gallery pictures. The database forbids marking any file that belongs to a patient as public. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [g] = z.uuid().safeParse(id).success ? await sql`select 1 from files f join gallery_items g on g.file_id = f.id where f.id = ${id} and f.is_public and f.category = 'gallery' and g.published` : [];
  if (!g) return new Response("Not found", { status: 404 });
  const f = (await readFile(id))!;
  return new Response(new Uint8Array(f.data), { headers: { "content-type": f.mime, "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox" } });
}
