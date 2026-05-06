import { NextResponse } from "next/server";
import { createDemoOrder } from "@/lib/orders";

// Crée une commande de démonstration pour les tests.
export async function POST() {
  try {
    const order = createDemoOrder();
    return NextResponse.json(order);
  } catch (error) {
    console.error("Erreur lors de la création de la commande de démo:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création de la commande de démo." },
      { status: 500 }
    );
  }
}