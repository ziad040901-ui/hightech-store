import { NextResponse } from "next/server";
import { listOrders } from "@/lib/orders";

// Retourne toutes les commandes existantes.
export async function GET() {
  const orders = listOrders();
  return NextResponse.json(orders);
}