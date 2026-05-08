import { NextResponse } from "next/server";

import {
  AIServiceError,
  generateAssistantReply,
  type ChatMessage,
} from "@/lib/ai";

export const runtime = "nodejs";

type ChatRequestBody = {
  messages?: ChatMessage[];
};

export async function POST(request: Request) {
  let body: ChatRequestBody;

  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Payload JSON invalide." },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json(
      { error: "messages[] est requis pour interroger le chatbot." },
      { status: 400 }
    );
  }

  try {
    const reply = await generateAssistantReply(body.messages);

    return NextResponse.json(
      {
        message: { role: "assistant", content: reply.content },
        rag: {
          sources: reply.rag.sources,
          products: reply.rag.products,
          logs: reply.rag.logs,
          query: reply.rag.query,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    if (error instanceof AIServiceError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }

    return NextResponse.json(
      { error: "Erreur inattendue pendant la generation IA." },
      { status: 500 }
    );
  }
}
