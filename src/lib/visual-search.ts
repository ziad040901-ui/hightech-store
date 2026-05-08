import { products } from "@/lib/products";

export const VISUAL_SEARCH_MAX_FILE_SIZE = 4 * 1024 * 1024;
export const VISUAL_SEARCH_ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type VisualImageMetadata = {
  fileName: string;
  mimeType: string;
  size: number;
  width: number | null;
  height: number | null;
  aspectRatio: number | null;
  keywords: string[];
  colors: string[];
  categories: string[];
};

export type VisualSearchResult = {
  product: (typeof products)[number];
  score: number;
  reasons: string[];
  matchedTags: string[];
};

const PRODUCT_VISUAL_TAGS: Record<number, string[]> = {
  1: ["watch", "chronograph", "steel", "blue", "dial", "luxury", "horlogerie"],
  2: ["airpods", "earbuds", "audio", "white", "wireless", "compact"],
  3: ["watch", "diver", "automatic", "steel", "luxury", "horlogerie"],
  4: ["smartwatch", "watch", "titanium", "wearable", "screen", "strap"],
  5: ["headphones", "audio", "over-ear", "aluminum", "premium"],
  6: ["smartwatch", "watch", "black", "sport", "wearable", "ultra"],
  7: ["headphones", "audio", "studio", "black", "large", "over-ear"],
  8: ["watch", "dress", "sapphire", "silver", "formal", "horlogerie"],
  9: ["case", "leather", "travel", "brown", "accessory", "accessoires"],
  10: ["dock", "charger", "charging", "aluminum", "desk", "accessory"],
  11: ["earbuds", "audio", "compact", "wireless", "polished"],
  12: ["smartwatch", "watch", "ceramic", "blue", "wearable"],
};

const COLOR_WORDS = [
  "black",
  "white",
  "blue",
  "silver",
  "brown",
  "gold",
  "green",
  "red",
  "steel",
  "titanium",
  "ceramic",
  "leather",
  "aluminum",
];

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Audio: ["audio", "airpods", "earbuds", "headphones", "speaker", "wireless"],
  Horlogerie: ["watch", "chronograph", "diver", "dress", "sapphire", "dial"],
  Smartwatches: ["smartwatch", "wearable", "screen", "strap", "fitness"],
  Accessoires: ["case", "dock", "charger", "charging", "accessory", "travel"],
};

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

function readUInt16BE(bytes: Uint8Array, offset: number) {
  return (bytes[offset] << 8) + bytes[offset + 1];
}

function readUInt32BE(bytes: Uint8Array, offset: number) {
  return (
    bytes[offset] * 256 ** 3 +
    bytes[offset + 1] * 256 ** 2 +
    bytes[offset + 2] * 256 +
    bytes[offset + 3]
  );
}

function extractPngDimensions(bytes: Uint8Array) {
  if (
    bytes.length < 24 ||
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47
  ) {
    return null;
  }

  return {
    width: readUInt32BE(bytes, 16),
    height: readUInt32BE(bytes, 20),
  };
}

function extractJpegDimensions(bytes: Uint8Array) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return null;
  }

  let offset = 2;
  while (offset < bytes.length - 9) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    const marker = bytes[offset + 1];
    const blockLength = readUInt16BE(bytes, offset + 2);
    const isStartOfFrame =
      marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);

    if (isStartOfFrame) {
      return {
        height: readUInt16BE(bytes, offset + 5),
        width: readUInt16BE(bytes, offset + 7),
      };
    }

    offset += 2 + blockLength;
  }

  return null;
}

function extractWebpDimensions(bytes: Uint8Array) {
  const header = new TextDecoder("ascii").decode(bytes.slice(0, 16));
  if (!header.startsWith("RIFF") || !header.includes("WEBP") || bytes.length < 30) {
    return null;
  }

  const chunk = new TextDecoder("ascii").decode(bytes.slice(12, 16));
  if (chunk === "VP8X" && bytes.length >= 30) {
    const width = 1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16);
    const height = 1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16);
    return { width, height };
  }

  return null;
}

function extractDimensions(bytes: Uint8Array, mimeType: string) {
  const dimensions =
    mimeType === "image/png"
      ? extractPngDimensions(bytes)
      : mimeType === "image/jpeg"
        ? extractJpegDimensions(bytes)
        : mimeType === "image/webp"
          ? extractWebpDimensions(bytes)
          : null;
  const detectedDimensions =
    dimensions ||
    extractPngDimensions(bytes) ||
    extractJpegDimensions(bytes) ||
    extractWebpDimensions(bytes);

  if (!detectedDimensions || detectedDimensions.width <= 0 || detectedDimensions.height <= 0) {
    return { width: null, height: null, aspectRatio: null };
  }

  return {
    ...detectedDimensions,
    aspectRatio: Number((detectedDimensions.width / detectedDimensions.height).toFixed(2)),
  };
}

function inferMetadata(fileName: string, mimeType: string, size: number, bytes: Uint8Array) {
  const fileTokens = tokenize(fileName);
  const dimensions = extractDimensions(bytes, mimeType);
  const colors = COLOR_WORDS.filter((color) => fileTokens.includes(color));
  const categories = Object.entries(CATEGORY_KEYWORDS)
    .filter(([, keywords]) => keywords.some((keyword) => fileTokens.includes(keyword)))
    .map(([category]) => category);

  return {
    fileName,
    mimeType,
    size,
    ...dimensions,
    keywords: fileTokens,
    colors,
    categories,
  } satisfies VisualImageMetadata;
}

function scoreProduct(metadata: VisualImageMetadata, product: (typeof products)[number]) {
  const productTags = new Set([
    ...tokenize(product.name),
    ...tokenize(product.description),
    ...tokenize(product.category),
    ...(PRODUCT_VISUAL_TAGS[product.id] || []),
  ]);
  const reasons: string[] = [];
  const matchedTags: string[] = [];
  let score = 0;

  for (const keyword of metadata.keywords) {
    if (productTags.has(keyword)) {
      score += 0.22;
      matchedTags.push(keyword);
    }
  }

  for (const color of metadata.colors) {
    if (productTags.has(color)) {
      score += 0.18;
      matchedTags.push(color);
      reasons.push(`couleur ${color}`);
    }
  }

  if (metadata.categories.includes(product.category)) {
    score += 0.35;
    reasons.push(`categorie ${product.category}`);
  }

  if (metadata.aspectRatio) {
    if (metadata.aspectRatio > 1.15 && product.category === "Audio") {
      score += 0.08;
      reasons.push("format paysage proche des visuels audio");
    }
    if (metadata.aspectRatio <= 1.15 && ["Horlogerie", "Smartwatches"].includes(product.category)) {
      score += 0.08;
      reasons.push("format carre/portrait proche des montres");
    }
  }

  if (metadata.size > 1_000_000 && product.price >= 600) {
    score += 0.05;
    reasons.push("image detaillee associee aux produits premium");
  }

  if (score === 0) {
    score = product.category === "Audio" ? 0.08 : 0.04;
    reasons.push("fallback catalogue");
  }

  return {
    product,
    score: Number(Math.min(score, 1).toFixed(3)),
    reasons: reasons.length > 0 ? Array.from(new Set(reasons)) : ["similarite catalogue"],
    matchedTags: Array.from(new Set(matchedTags)).slice(0, 6),
  };
}

export async function analyzeVisualSearchImage(file: File) {
  if (!VISUAL_SEARCH_ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Format image non supporte. Utilisez JPG, PNG ou WebP.");
  }

  if (file.size > VISUAL_SEARCH_MAX_FILE_SIZE) {
    throw new Error("Image trop lourde. Taille maximum: 4 Mo.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const metadata = inferMetadata(file.name, file.type, file.size, bytes);
  const results = products
    .map((product) => scoreProduct(metadata, product))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  return {
    metadata,
    results,
  };
}
