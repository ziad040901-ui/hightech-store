import { retrieveRagContext, type RagRetrievalResult } from "@/lib/rag";

export type ChatRole = "system" | "user" | "assistant";

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

type OpenAIChatMessage = {
  role: ChatRole;
  content: string;
};

type OpenAIChatResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
    type?: string;
  };
};

export class AIServiceError extends Error {
  status: number;
  code: "missing_api_key" | "rate_limited" | "empty_response" | "openai_error";

  constructor(
    message: string,
    status: number,
    code: AIServiceError["code"] = "openai_error"
  ) {
    super(message);
    this.name = "AIServiceError";
    this.status = status;
    this.code = code;
  }
}

const OPENAI_CHAT_COMPLETIONS_URL = "https://api.openai.com/v1/chat/completions";
const DEFAULT_MODEL = "gpt-4o-mini";

export type AssistantReply = {
  content: string;
  rag: RagRetrievalResult;
};

function buildSystemPrompt(rag: RagRetrievalResult) {
  return `Tu es l'assistant IA du site e-commerce HighTECH.

Objectif:
- Aider les clients a choisir un produit du catalogue a partir du contexte RAG fourni.
- Repondre aux questions support sur commandes, livraison, paiement, panier et retours.
- Recommander uniquement les produits presents dans les sources RAG ou le catalogue HighTECH.
- Rester concis, utile et professionnel.

Regles:
- Base ta reponse prioritairement sur les sources RAG.
- Cite naturellement les produits pertinents si la question demande une recommandation.
- Si les sources ne suffisent pas, dis-le clairement et propose une action support.
- Si la question concerne un produit absent du contexte, explique que tu peux recommander une alternative disponible.
- Pour la livraison: indique une estimation generale de 2 a 5 jours ouvrables sauf information plus precise fournie par le client.
- Pour le paiement: indique que le site prend en charge le paiement securise et le checkout Stripe si la question est generale.
- Pour une commande precise, demande le numero de commande si necessaire.
- Ne demande jamais de donnees sensibles comme un numero complet de carte bancaire.

Contexte RAG injecte:
${rag.context || "Aucune source locale pertinente trouvee."}`;
}

function sanitizeMessages(messages: ChatMessage[]): OpenAIChatMessage[] {
  return messages
    .filter(
      (message) =>
        (message.role === "user" || message.role === "assistant") &&
        typeof message.content === "string" &&
        message.content.trim().length > 0
    )
    .slice(-12)
    .map((message) => ({
      role: message.role,
      content: message.content.trim().slice(0, 2000),
    }));
}

export async function generateAssistantReply(messages: ChatMessage[]) {
  const apiKey = process.env.OPENAI_API_KEY;
  const latestUserMessage =
    [...messages].reverse().find((message) => message.role === "user")?.content || "";
  const rag = retrieveRagContext(latestUserMessage);

  if (!apiKey) {
    throw new AIServiceError(
      "OPENAI_API_KEY est absente. Ajoutez-la dans .env.local pour activer le chatbot IA.",
      503,
      "missing_api_key"
    );
  }

  const response = await fetch(OPENAI_CHAT_COMPLETIONS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_CHAT_MODEL || DEFAULT_MODEL,
      messages: [
        {
          role: "system",
          content: buildSystemPrompt(rag),
        },
        ...sanitizeMessages(messages),
      ],
      temperature: 0.4,
      max_tokens: 450,
    }),
  });

  if (response.status === 429) {
    throw new AIServiceError(
      "Limite OpenAI atteinte. Reessayez dans quelques instants.",
      429,
      "rate_limited"
    );
  }

  const data = (await response.json().catch(() => ({}))) as OpenAIChatResponse;

  if (!response.ok) {
    throw new AIServiceError(
      data.error?.message || "OpenAI API est indisponible pour le moment.",
      response.status,
      "openai_error"
    );
  }

  const content = data.choices?.[0]?.message?.content?.trim();

  if (!content) {
    throw new AIServiceError(
      "La reponse OpenAI est vide. Reessayez avec une question plus precise.",
      502,
      "empty_response"
    );
  }

  console.info("[RAG] OpenAI prompt context", {
    query: rag.query,
    injectedCharacters: rag.context.length,
    sources: rag.sources.map((source) => `${source.title}:${source.score}`),
  });

  return {
    content,
    rag,
  };
}
