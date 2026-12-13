// ---------------------------------------------------------------------------
// /api/sync — progress sync between devices by a personal code.
//
// The app turns the code into SHA-256 before calling us, so the code itself
// never reaches the server; the hash is only a file name. What is stored is the
// study progress (which topics, quiz scores) — nothing personal.
// ---------------------------------------------------------------------------
import { BlobNotFoundError, get, put } from "@vercel/blob";

declare const process: { env: Record<string, string | undefined> };

const ID = /^[0-9a-f]{64}$/;
const MAX_BYTES = 256 * 1024; // progress plus one review card per quiz question stays well under 100 KB

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

const pathFor = (id: string) => `progress/${id}.json`;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Only a progress document is accepted — this is not general storage. */
function looksLikeProgress(v: unknown): boolean {
  if (!isObj(v) || !isObj(v.topics)) return false;
  if (!Array.isArray(v.days) || !Array.isArray(v.exams)) return false;
  if (Object.keys(v.topics).length > 500 || v.days.length > 3000 || v.exams.length > 100) return false;
  return Object.values(v.topics).every(isObj) && v.days.every((d) => typeof d === "string" && d.length <= 10);
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  if (url.searchParams.has("ping")) return json({ configured: !!process.env.BLOB_READ_WRITE_TOKEN });
  const id = url.searchParams.get("id") ?? "";
  if (!ID.test(id)) return json({ error: "bad id" }, 400);
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json({ error: "no_store" }, 503);
  try {
    const found = await get(pathFor(id), { access: "private", useCache: false });
    if (!found) return json({ error: "not found" }, 404);
    if (found.statusCode !== 200) return json({ error: "store" }, 502);
    const text = await new Response(found.stream).text();
    return new Response(text, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
  } catch (error) {
    // Only "it doesn't exist yet" may look like 404: on any other failure the
    // client must not upload its local copy over the stored one.
    if (error instanceof BlobNotFoundError) return json({ error: "not found" }, 404);
    return json({ error: "store" }, 502);
  }
}

export async function PUT(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const id = url.searchParams.get("id") ?? "";
  if (!ID.test(id)) return json({ error: "bad id" }, 400);
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json({ error: "no_store" }, 503);

  const body = await request.text();
  if (body.length > MAX_BYTES) return json({ error: "too large" }, 413);
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return json({ error: "bad body" }, 400);
  }
  if (!looksLikeProgress(parsed)) return json({ error: "bad body" }, 400);

  try {
    await put(pathFor(id), body, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    });
  } catch {
    return json({ error: "store" }, 502);
  }
  return json({ ok: true, at: Date.now() });
}
