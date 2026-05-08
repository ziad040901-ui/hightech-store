"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Bot, Loader2, MessageCircle, Send, X } from "lucide-react";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  sources?: RagSource[];
  products?: RagSource[];
};

type ChatApiResponse = {
  message?: ChatMessage;
  rag?: {
    sources?: RagSource[];
    products?: RagSource[];
  };
  error?: string;
};

type RagSource = {
  id: string;
  type: "product" | "faq" | "support";
  title: string;
  score: number;
  productId?: number;
  category?: string;
  price?: number;
};

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    role: "assistant",
    content:
      "Bonjour, je suis l'assistant HighTECH. Je peux vous aider a choisir un produit, suivre une commande, ou repondre aux questions livraison et paiement.",
  },
];

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, isOpen]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const content = input.trim();
    if (!content || isLoading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setInput("");
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages: nextMessages }),
      });

      const data = (await response.json().catch(() => ({}))) as ChatApiResponse;

      if (!response.ok || !data.message?.content) {
        throw new Error(
          data.error ||
            "Le chatbot est momentanement indisponible. Reessayez dans quelques instants."
        );
      }

      setMessages((current) => [
        ...current,
        {
          ...(data.message as ChatMessage),
          sources: data.rag?.sources || [],
          products: data.rag?.products || [],
        },
      ]);
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "Le chatbot est momentanement indisponible.";

      setError(message);
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: message,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div
      data-testid="global-chatbot"
      className="fixed bottom-24 right-5 z-[9999] flex flex-col items-end gap-3 sm:bottom-28 sm:right-6"
    >
      {isOpen ? (
        <section className="flex h-[min(680px,calc(100vh-7rem))] w-[calc(100vw-2.5rem)] max-w-[25rem] flex-col overflow-hidden rounded-[1rem] border border-white/15 bg-[#07111f]/95 shadow-[0_24px_80px_rgba(2,6,23,0.55)] backdrop-blur-xl">
          <header className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-400/15 text-cyan-100">
                <Bot size={20} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  Assistant HighTECH
                </p>
                <p className="truncate text-xs text-slate-400">
                  Catalogue, commandes, livraison, paiement
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-slate-300 transition hover:border-white/25 hover:bg-white/10 hover:text-white"
              aria-label="Fermer le chatbot"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((message, index) => {
              const isUser = message.role === "user";

              return (
                <div
                  key={`${message.role}-${index}`}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div className="max-w-[85%]">
                    <div
                      className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? "bg-cyan-400 text-slate-950"
                          : "border border-white/10 bg-white/[0.06] text-slate-100"
                      }`}
                    >
                      {message.content}
                    </div>

                    {!isUser && message.sources && message.sources.length > 0 ? (
                      <div className="mt-2 rounded-2xl border border-cyan-300/15 bg-cyan-300/10 p-3 text-xs text-cyan-50">
                        <p className="font-semibold uppercase tracking-[0.22em] text-cyan-200">
                          Sources utilisees
                        </p>
                        <div className="mt-2 space-y-2">
                          {message.sources.slice(0, 4).map((source) => (
                            <div
                              key={source.id}
                              className="rounded-xl border border-white/10 bg-[#06101d]/80 px-3 py-2"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <span className="font-semibold text-white">{source.title}</span>
                                <span className="text-cyan-200">
                                  {(source.score * 100).toFixed(0)}%
                                </span>
                              </div>
                              <p className="mt-1 text-slate-400">
                                {source.type === "product"
                                  ? `${source.category} - ${source.price?.toLocaleString("fr-FR", {
                                      style: "currency",
                                      currency: "EUR",
                                    })}`
                                  : source.type.toUpperCase()}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}

            {isLoading ? (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 text-sm text-slate-200">
                  <Loader2 className="animate-spin" size={16} aria-hidden="true" />
                  Generation de la reponse...
                </div>
              </div>
            ) : null}

            <div ref={messagesEndRef} />
          </div>

          {error ? (
            <div className="border-t border-amber-300/20 bg-amber-400/10 px-4 py-2 text-xs text-amber-100">
              {error}
            </div>
          ) : null}

          <form
            onSubmit={handleSubmit}
            className="flex items-end gap-2 border-t border-white/10 bg-[#050d18] p-3"
          >
            <label className="sr-only" htmlFor="chatbot-message">
              Message
            </label>
            <textarea
              id="chatbot-message"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              rows={1}
              placeholder="Posez une question..."
              className="max-h-28 min-h-11 flex-1 resize-none rounded-xl border border-white/10 bg-white/[0.06] px-3 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-300/50 focus:bg-white/[0.09]"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || input.trim().length === 0}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-400 text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Envoyer le message"
            >
              <Send size={18} aria-hidden="true" />
            </button>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-cyan-200/30 bg-cyan-400 text-slate-950 shadow-[0_18px_50px_rgba(34,211,238,0.24)] transition hover:-translate-y-0.5 hover:bg-cyan-300"
        aria-label={isOpen ? "Fermer le chatbot" : "Ouvrir le chatbot"}
      >
        <MessageCircle size={24} aria-hidden="true" />
      </button>
    </div>
  );
}
