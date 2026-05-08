import { products } from "@/lib/products";

export type RagSourceType = "product" | "faq" | "support";

export type RagSource = {
  id: string;
  type: RagSourceType;
  title: string;
  content: string;
  score: number;
  productId?: number;
  category?: string;
  price?: number;
};

export type RagRetrievalResult = {
  query: string;
  context: string;
  sources: RagSource[];
  products: RagSource[];
  logs: Array<{
    step: string;
    detail: string;
  }>;
};

type KnowledgeDocument = Omit<RagSource, "score"> & {
  keywords: string[];
};

const FAQ_DOCUMENTS: KnowledgeDocument[] = [
  {
    id: "faq-livraison",
    type: "faq",
    title: "Livraison",
    content:
      "Livraison estimee entre 2 et 5 jours ouvrables. Les commandes premium peuvent beneficier d'une preparation express selon disponibilite.",
    keywords: ["livraison", "delai", "expedition", "transport", "jours", "commande"],
  },
  {
    id: "faq-paiement",
    type: "faq",
    title: "Paiement securise",
    content:
      "Le paiement est securise via Stripe. Le client ne doit jamais partager son numero complet de carte bancaire dans le chat.",
    keywords: ["paiement", "stripe", "carte", "securise", "checkout", "payer"],
  },
  {
    id: "faq-stock",
    type: "faq",
    title: "Stock et disponibilite",
    content:
      "Le catalogue local represente les produits actuellement presentables. Pour un produit precis, verifier la fiche produit ou demander la reference.",
    keywords: ["stock", "disponible", "disponibilite", "rupture", "reference", "produit"],
  },
  {
    id: "faq-retours",
    type: "faq",
    title: "Retours et support",
    content:
      "Le support client peut accompagner les retours, commandes, questions produit et suivi apres achat. Pour une commande precise, demander le numero de commande.",
    keywords: ["retour", "support", "aide", "commande", "remboursement", "suivi"],
  },
  {
    id: "support-recommandation",
    type: "support",
    title: "Recommandations e-commerce",
    content:
      "Pour recommander un produit, tenir compte de la categorie, du prix, de l'usage demande et limiter les suggestions aux produits du catalogue HighTECH.",
    keywords: ["recommande", "suggestion", "choisir", "meilleur", "comparaison", "conseil"],
  },
];

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokenize(value: string) {
  return normalizeText(value)
    .split(/\s+/)
    .filter((token) => token.length > 1);
}

function toProductDocuments(): KnowledgeDocument[] {
  return products.map((product) => ({
    id: `product-${product.id}`,
    type: "product",
    title: product.name,
    content: `${product.name}. Categorie: ${product.category}. Prix: ${product.price} EUR. ${product.description}`,
    keywords: [
      product.name,
      product.category,
      product.description,
      String(product.price),
      "produit",
      "catalogue",
    ],
    productId: product.id,
    category: product.category,
    price: product.price,
  }));
}

function calculateSimilarity(query: string, document: KnowledgeDocument) {
  const queryTokens = tokenize(query);
  const documentText = normalizeText(
    `${document.title} ${document.content} ${document.keywords.join(" ")}`
  );
  const documentTokens = new Set(tokenize(documentText));

  if (queryTokens.length === 0) {
    return 0;
  }

  let score = 0;
  for (const token of queryTokens) {
    if (documentTokens.has(token)) {
      score += 2;
      continue;
    }

    if (documentText.includes(token)) {
      score += 1;
    }
  }

  if (document.type === "product" && queryTokens.some((token) => documentText.includes(token))) {
    score += 0.8;
  }

  if (normalizeText(document.title).includes(normalizeText(query))) {
    score += 2.5;
  }

  return Number((score / (queryTokens.length * 2 + 2.5)).toFixed(3));
}

export function retrieveRagContext(query: string, maxSources = 6): RagRetrievalResult {
  const logs: RagRetrievalResult["logs"] = [];
  const normalizedQuery = query.trim();
  const documents = [...toProductDocuments(), ...FAQ_DOCUMENTS];

  logs.push({
    step: "documents_loaded",
    detail: `${documents.length} documents locaux indexes (${products.length} produits + ${FAQ_DOCUMENTS.length} FAQ/support).`,
  });

  const sources = documents
    .map((document) => ({
      ...document,
      score: calculateSimilarity(normalizedQuery, document),
    }))
    .filter((document) => document.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSources);

  const productSources = sources.filter((source) => source.type === "product");

  logs.push({
    step: "retrieval_scored",
    detail: `${sources.length} sources retenues. Top score: ${sources[0]?.score ?? 0}.`,
  });

  const context = sources
    .map((source, index) => {
      const metadata =
        source.type === "product"
          ? `Produit #${source.productId}, categorie ${source.category}, prix ${source.price} EUR`
          : `Document ${source.type}`;

      return `[Source ${index + 1}] ${source.title} (${metadata}, score ${source.score})\n${source.content}`;
    })
    .join("\n\n");

  logs.push({
    step: "context_built",
    detail: `${context.length} caracteres injectes dans le prompt OpenAI.`,
  });

  console.info("[RAG] Retrieval", {
    query: normalizedQuery,
    sources: sources.map((source) => ({
      id: source.id,
      title: source.title,
      type: source.type,
      score: source.score,
    })),
  });

  return {
    query: normalizedQuery,
    context,
    sources,
    products: productSources,
    logs,
  };
}
