import { NextResponse } from "next/server";
import { releaseStock } from "@/lib/inventory";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const sku = String(body?.sku || "");
    const quantity = Number(body?.quantity || 0);

    if (!sku || quantity <= 0) {
      return NextResponse.json({ error: "sku et quantity sont requis." }, { status: 400 });
    }

    const stock = await releaseStock(sku, quantity);
    return NextResponse.json({ stock });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Impossible de liberer le stock." },
      { status: 500 }
    );
  }
}
