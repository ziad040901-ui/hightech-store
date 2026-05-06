import { NextResponse } from "next/server";
import { getStock } from "@/lib/inventory";

export async function GET(
  _request: Request,
  context: { params: Promise<{ sku: string }> }
) {
  const { sku } = await context.params;
  const stock = await getStock(sku);

  if (!stock) {
    return NextResponse.json({ error: "SKU introuvable." }, { status: 404 });
  }

  return NextResponse.json({ stock });
}
