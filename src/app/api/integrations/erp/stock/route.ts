import { NextResponse } from "next/server";
import { syncStockFromERP } from "@/lib/integrations";

// Route de test pour synchroniser les mises a jour de stock depuis l'ERP.
// Retourne le nombre d'articles synchronises et la source (live si API ERP configuree, sinon mock).
export async function POST(_request: Request) {
  try {
    const result = await syncStockFromERP();
    return NextResponse.json({ success: true, updated: result.updated, source: result.source });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Impossible de synchroniser le stock depuis l'ERP." },
      { status: 500 }
    );
  }
}
