import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const secret = String(body?.secret || "");
  const path = body?.path ? String(body.path) : null;
  const tag = body?.tag ? String(body.tag) : null;

  if (!process.env.REVALIDATION_SECRET || secret !== process.env.REVALIDATION_SECRET) {
    return NextResponse.json({ error: "Invalid secret" }, { status: 401 });
  }

  if (!path && !tag) {
    return NextResponse.json(
      { error: "Aucun path ou tag fourni pour la revalidation." },
      { status: 400 }
    );
  }

  if (tag) {
    revalidateTag(tag, "max");
  }

  if (path) {
    revalidatePath(path);
  }

  return NextResponse.json({
    revalidated: true,
    path,
    tag,
    now: Date.now(),
  });
}
