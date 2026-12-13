import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

const ALLOWED_TAGS = new Set(["catalog", "categories", "products", "offers", "banners"]);

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { tags?: string[] };
    const requested = Array.isArray(body.tags) && body.tags.length > 0 ? body.tags : ["offers", "products"];
    const applied: string[] = [];

    for (const tag of requested) {
      if (ALLOWED_TAGS.has(tag)) {
        revalidateTag(tag, "max");
        applied.push(tag);
      }
    }

    return NextResponse.json({ ok: true, revalidated: applied });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
