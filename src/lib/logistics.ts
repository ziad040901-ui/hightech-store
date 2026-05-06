import axios from "axios";
import { Buffer } from "buffer";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import {
  getOrderByTrackingNumber,
  getOrderById,
  attachShipmentToOrder,
  addDeliveryEvent,
  type DeliveryHistoryEvent,
  type OrderRecord,
} from "@/lib/orders";

export type CarrierId = "colissimo" | "chronopost" | "ups" | "dhl";

export interface ShippingRequestItem {
  id: number;
  sku?: string;
  quantity: number;
  price: number;
  name?: string;
}

export interface ShippingEstimate {
  id: string;
  label: string;
  description: string;
  provider: string;
  deliveryEstimate: string;
  price: number;
  currency: "EUR";
  carrier: CarrierId;
  service: string;
  estimatedDays: number;
  deliveryDate: string | null;
  billableWeightKg: number;
  trackingSupported: boolean;
  source: "live" | "mock";
}

export interface ShippingEstimateRequest {
  items: ShippingRequestItem[];
  destinationCountry: string;
  postalCode?: string;
}

export interface ShipmentQuoteRequest {
  sender: {
    postalCode: string;
    city: string;
    countryCode: string;
  };
  recipient: {
    postalCode: string;
    city: string;
    countryCode: string;
  };
  parcel: {
    weightKg: number;
    lengthCm: number;
    widthCm: number;
    heightCm: number;
  };
  options: {
    insurance: boolean;
    signature: boolean;
  };
  items: ShippingRequestItem[];
  subtotal: number;
}

export interface ShipmentLabelInput {
  orderId: string;
  carrier: CarrierId;
  service: string;
  sender: {
    company: string;
    address: string;
    city: string;
    postalCode: string;
    countryCode: string;
    email: string;
  };
  recipient: {
    firstName: string;
    lastName: string;
    address: string;
    city: string;
    postalCode: string;
    countryCode: string;
    email: string;
    phone?: string;
  };
  parcel: {
    weightKg: number;
  };
}

export interface ShipmentLabelResult {
  trackingNumber: string;
  labelPath: string;
  labelUrl: string;
  carrier: CarrierId;
  generatedAt: string;
  source: "live" | "mock";
}

export interface TrackingEvent {
  code: string;
  label: string;
  location: string | null;
  timestamp: string | null;
}

export interface TrackingResult {
  carrier: CarrierId;
  trackingNumber: string;
  status: string;
  statusLabel: string;
  location: string | null;
  timestamp: string | null;
  events: TrackingEvent[];
  source: "live" | "mock";
}

export type ShipmentStatus =
  | "pending"
  | "label_created"
  | "shipped"
  | "in_transit"
  | "out_for_delivery"
  | "delivered";

const DEFAULT_CARRIER: CarrierId = "colissimo";

function isCarrierId(value: string): value is CarrierId {
  return ["colissimo", "chronopost", "ups", "dhl"].includes(value);
}

function generateMockTrackingNumber(carrier: CarrierId) {
  if (carrier === "ups") {
    const base = Math.floor(1000000000 + Math.random() * 8999999999);
    return `1Z${base}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${String.fromCharCode(
      65 + Math.floor(Math.random() * 26)
    )}`;
  }

  if (carrier === "dhl") {
    return `JD${Math.floor(100000000000000000 + Math.random() * 899999999999999999)}`;
  }

  if (carrier === "chronopost") {
    return `CP${Math.floor(1000000000 + Math.random() * 8999999999)}FR`;
  }

  return `EE${Math.floor(10000000000 + Math.random() * 89999999999)}FR`;
}

function getDeliveryStatusLabel(status: ShipmentStatus) {
  switch (status) {
    case "pending":
      return "Expedition en attente";
    case "label_created":
      return "Etiquette de livraison creee";
    case "shipped":
      return "Colis depose chez le transporteur";
    case "in_transit":
      return "Colis en cours de transport";
    case "out_for_delivery":
      return "Colis en cours de livraison";
    case "delivered":
      return "Livraison effectuee";
    default:
      return "Statut inconnu";
  }
}

export type CarrierAuthType = "contract_credentials" | "api_key" | "oauth_client_credentials";

export type CarrierServiceConfig = {
  code: string;
  label: string;
  description: string;
  basePrice: number;
  multiplier: number;
  estimatedDays: number;
};

export type CarrierConfig = {
  name: string;
  authType: CarrierAuthType;
  baseUrl: string;
  sandboxBaseUrl?: string;
  supportsSandbox: boolean;
  services: CarrierServiceConfig[];
};

export type ShipmentQuoteResponse = {
  carrier: CarrierId;
  service: string;
  serviceCode: string;
  provider: string;
  description: string;
  priceTTC: number;
  priceHT: number;
  estimatedDays: number;
  deliveryDate: string | null;
  currency: "EUR";
  billableWeightKg: number;
  trackingSupported: boolean;
  source: "live" | "mock";
};

type CacheEntry<T> = {
  expiresAt: number;
  value: T;
};

export type CarrierClient = {
  carrier: CarrierId;
  config: CarrierConfig;
  getRates: (quote: ShipmentQuoteRequest) => Promise<ShipmentQuoteResponse[]>;
  createLabel: (input: ShipmentLabelInput) => Promise<ShipmentLabelResult>;
  trackShipment: (trackingNumber: string) => Promise<TrackingResult>;
  // Backward-compatible aliases used by the existing label/tracking endpoints.
  generateLabel: (input: ShipmentLabelInput) => Promise<ShipmentLabelResult>;
  track: (trackingNumber: string) => Promise<TrackingResult>;
};

const rateCache = new Map<string, CacheEntry<ShipmentQuoteResponse[]>>();
const trackingCache = new Map<string, CacheEntry<TrackingResult>>();
const tokenCache = new Map<string, CacheEntry<string>>();

const DEFAULT_ITEM_WEIGHT_KG = 0.45;
const DEFAULT_LABEL_DIR = path.join(process.cwd(), "public", "labels");
const LOGISTICS_MOCK_MODE = process.env.LOGISTICS_ENABLE_LIVE_API !== "true";
const USE_CARRIER_SANDBOX = process.env.LOGISTICS_USE_SANDBOX === "true";

// Centralized carrier registry for the report: one place shows supported carriers,
// authentication mode, base URLs, sandbox capability and available services.
export const CARRIER_CONFIG: Record<CarrierId, CarrierConfig> = {
  colissimo: {
    name: "La Poste - Colissimo",
    authType: "contract_credentials",
    baseUrl: "https://ws.colissimo.fr/sls-ws/SlsServiceWSRest/2.0",
    sandboxBaseUrl: "https://ws.colissimo.fr/sls-ws/SlsServiceWSRest/2.0",
    supportsSandbox: true,
    services: [
      {
        code: "colissimo_home",
        label: "Colissimo Domicile",
        description: "Livraison standard avec suivi pour la France et l'Europe.",
        basePrice: 6.5,
        multiplier: 1,
        estimatedDays: 3,
      },
      {
        code: "colissimo_signature",
        label: "Colissimo Signature",
        description: "Livraison avec signature et assurance standard.",
        basePrice: 8.5,
        multiplier: 1.1,
        estimatedDays: 2,
      },
    ],
  },
  chronopost: {
    name: "Chronopost",
    authType: "contract_credentials",
    baseUrl: "https://ws.chronopost.fr/shipping-cxf/ShippingServiceWS",
    sandboxBaseUrl: "https://ws.chronopost.fr/shipping-cxf/ShippingServiceWS",
    supportsSandbox: true,
    services: [
      {
        code: "chronopost_express",
        label: "Chronopost Express",
        description: "Livraison rapide J+1/J+2 pour les commandes prioritaires.",
        basePrice: 11.5,
        multiplier: 1.15,
        estimatedDays: 1,
      },
    ],
  },
  ups: {
    name: "UPS",
    authType: "oauth_client_credentials",
    baseUrl: "https://onlinetools.ups.com/api",
    sandboxBaseUrl: "https://wwwcie.ups.com/api",
    supportsSandbox: true,
    services: [
      {
        code: "ups_standard",
        label: "UPS Standard",
        description: "Service standard fiable avec tracking detaille.",
        basePrice: 9.25,
        multiplier: 1.08,
        estimatedDays: 3,
      },
      {
        code: "ups_express",
        label: "UPS Express Saver",
        description: "Service express international avec priorite de traitement.",
        basePrice: 15.8,
        multiplier: 1.22,
        estimatedDays: 2,
      },
    ],
  },
  dhl: {
    name: "DHL Express",
    authType: "api_key",
    baseUrl: "https://api-eu.dhl.com",
    sandboxBaseUrl: "https://api-sandbox.dhl.com",
    supportsSandbox: true,
    services: [
      {
        code: "dhl_express_worldwide",
        label: "DHL Express Worldwide",
        description: "Livraison express internationale et couverture mondiale.",
        basePrice: 16.5,
        multiplier: 1.28,
        estimatedDays: 2,
      },
    ],
  },
};

export function getCarrierBaseUrl(carrier: CarrierId) {
  const config = CARRIER_CONFIG[carrier];
  if (USE_CARRIER_SANDBOX && config.supportsSandbox && config.sandboxBaseUrl) {
    return config.sandboxBaseUrl;
  }

  return config.baseUrl;
}

function hasCarrierCredentials(carrier: CarrierId) {
  if (carrier === "colissimo") {
    return Boolean(process.env.COLISSIMO_CONTRACT && process.env.COLISSIMO_PASSWORD);
  }

  if (carrier === "chronopost") {
    return Boolean(
      process.env.CHRONOPOST_ACCOUNT_NUMBER &&
        (process.env.CHRONOPOST_PASSWORD || process.env.CHRONOPOST_API_KEY)
    );
  }

  if (carrier === "ups") {
    return Boolean(process.env.UPS_CLIENT_ID && process.env.UPS_CLIENT_SECRET);
  }

  return Boolean(process.env.DHL_API_KEY);
}

function normalizeCountryCode(country: string | undefined) {
  if (!country) {
    return "FR";
  }

  const code = country.trim().toUpperCase();
  if (code === "MA" || code === "MAROC" || code === "MOROCCO") {
    return "MA";
  }

  if (code === "FR" || code === "FRANCE" || code === "FRA") {
    return "FR";
  }

  return code;
}

function hashCacheKey(value: unknown) {
  return Buffer.from(JSON.stringify(value)).toString("base64");
}

function getCachedValue<T>(cache: Map<string, CacheEntry<T>>, key: string) {
  const entry = cache.get(key);
  if (!entry) {
    return null;
  }

  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }

  return entry.value;
}

function setCachedValue<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T, ttlMs: number) {
  cache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}

function getDefaultSender() {
  return {
    postalCode: process.env.LOGISTICS_SENDER_POSTAL_CODE || "75001",
    city: process.env.LOGISTICS_SENDER_CITY || "Paris",
    countryCode: normalizeCountryCode(process.env.LOGISTICS_SENDER_COUNTRY || "FR"),
  };
}

function estimateParcelDimensions(items: ShippingRequestItem[]) {
  const quantity = items.reduce((sum, item) => sum + Math.max(item.quantity || 1, 1), 0);
  return {
    lengthCm: 30 + Math.min(quantity, 4) * 3,
    widthCm: 20 + Math.min(quantity, 3) * 2,
    heightCm: 12 + Math.min(quantity, 5) * 2,
  };
}

function calculateWeight(items: ShippingRequestItem[]) {
  return Math.max(
    0.2,
    items.reduce((total, item) => total + Math.max(item.quantity || 1, 1) * DEFAULT_ITEM_WEIGHT_KG, 0)
  );
}

export function getVolumetricWeight(parcel: {
  lengthCm: number;
  widthCm: number;
  heightCm: number;
}) {
  return Number(((parcel.lengthCm * parcel.widthCm * parcel.heightCm) / 5000).toFixed(2));
}

export function getBillableWeight(parcel: {
  weightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
}) {
  return Math.max(parcel.weightKg, getVolumetricWeight(parcel));
}

function calculateDeliveryDate(estimatedDays: number) {
  const deliveryDate = new Date();
  deliveryDate.setDate(deliveryDate.getDate() + estimatedDays);
  return deliveryDate.toISOString().split("T")[0];
}

function buildQuoteFromCart(request: ShippingEstimateRequest): ShipmentQuoteRequest {
  const sender = getDefaultSender();
  const recipientCountry = normalizeCountryCode(request.destinationCountry);
  const subtotal = request.items.reduce(
    (sum, item) => sum + Math.max(item.price || 0, 0) * Math.max(item.quantity || 1, 1),
    0
  );
  const parcelDimensions = estimateParcelDimensions(request.items);

  return {
    sender,
    recipient: {
      postalCode: request.postalCode || "00000",
      city: recipientCountry === "MA" ? "Casablanca" : "Paris",
      countryCode: recipientCountry,
    },
    parcel: {
      weightKg: calculateWeight(request.items),
      ...parcelDimensions,
    },
    options: {
      insurance: subtotal >= 500,
      signature: subtotal >= 250,
    },
    items: request.items,
    subtotal,
  };
}

function simulateRatesForCarrier(carrier: CarrierId, quote: ShipmentQuoteRequest): ShipmentQuoteResponse[] {
  const config = CARRIER_CONFIG[carrier];
  const billableWeightKg = getBillableWeight(quote.parcel);
  const isInternational = quote.sender.countryCode !== quote.recipient.countryCode;
  const isMorocco = quote.recipient.countryCode === "MA";

  return config.services.map((service) => {
    let price = service.basePrice + billableWeightKg * service.multiplier * 2.4;

    if (isInternational) {
      price += 4;
    }

    if (isMorocco && carrier !== "colissimo") {
      price += 3;
    }

    if (quote.options.signature) {
      price += 1.5;
    }

    if (quote.options.insurance) {
      price += Math.min(4, quote.subtotal * 0.004);
    }

    const priceTTC = Number(price.toFixed(2));
    const estimatedDays = service.estimatedDays + (isInternational ? 1 : 0);

    return {
      carrier,
      provider: config.name,
      service: service.label,
      serviceCode: service.code,
      description: service.description,
      priceTTC,
      priceHT: Number((priceTTC / 1.2).toFixed(2)),
      estimatedDays,
      deliveryDate: calculateDeliveryDate(estimatedDays),
      currency: "EUR",
      billableWeightKg,
      trackingSupported: true,
      source: "mock",
    };
  });
}

async function getUPSToken() {
  const cached = getCachedValue(tokenCache, "ups_token");
  if (cached) {
    return cached;
  }

  if (!process.env.UPS_CLIENT_ID || !process.env.UPS_CLIENT_SECRET) {
    throw new Error("Configuration UPS manquante.");
  }

  const credentials = Buffer.from(
    `${process.env.UPS_CLIENT_ID}:${process.env.UPS_CLIENT_SECRET}`
  ).toString("base64");

  const response = await axios.post(
    `${getCarrierBaseUrl("ups")}/security/v1/oauth/token`,
    "grant_type=client_credentials",
    {
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      timeout: 8000,
    }
  );

  const token = String(response.data.access_token);
  const ttlMs = Math.max(60000, (Number(response.data.expires_in || 3600) - 60) * 1000);
  setCachedValue(tokenCache, "ups_token", token, ttlMs);
  return token;
}

async function getLiveUPSRates(quote: ShipmentQuoteRequest) {
  const token = await getUPSToken();
  const payload = {
    RateRequest: {
      Shipment: {
        Shipper: {
          Address: {
            PostalCode: quote.sender.postalCode,
            CountryCode: quote.sender.countryCode,
          },
        },
        ShipTo: {
          Address: {
            PostalCode: quote.recipient.postalCode,
            CountryCode: quote.recipient.countryCode,
          },
        },
        Package: {
          PackagingType: { Code: "02" },
          Dimensions: {
            UnitOfMeasurement: { Code: "CM" },
            Length: String(quote.parcel.lengthCm),
            Width: String(quote.parcel.widthCm),
            Height: String(quote.parcel.heightCm),
          },
          PackageWeight: {
            UnitOfMeasurement: { Code: "KGS" },
            Weight: String(quote.parcel.weightKg),
          },
        },
      },
    },
  };

  const response = await axios.post(`${getCarrierBaseUrl("ups")}/rating/v1/rate`, payload, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    timeout: 8000,
  });

  const shipments = response.data?.RateResponse?.RatedShipment;
  if (!Array.isArray(shipments)) {
    throw new Error("UPS a retourne une reponse inattendue.");
  }

  return shipments.map((rate: any) => ({
    carrier: "ups" as CarrierId,
    provider: CARRIER_CONFIG.ups.name,
    service: rate.Service?.Description || "UPS Service",
    serviceCode: rate.Service?.Code || "ups_live",
    description: "Tarif retourne par UPS.",
    priceTTC: Number(rate.TotalCharges?.MonetaryValue || 0),
    priceHT: Number((Number(rate.TotalCharges?.MonetaryValue || 0) / 1.2).toFixed(2)),
    estimatedDays: Number(rate.GuaranteedDelivery?.BusinessDaysInTransit || 3),
    deliveryDate: rate.GuaranteedDelivery?.DeliveryByTime || null,
    currency: "EUR" as const,
    billableWeightKg: getBillableWeight(quote.parcel),
    trackingSupported: true,
    source: "live" as const,
  }));
}

async function getLiveDHLRates(quote: ShipmentQuoteRequest) {
  if (!process.env.DHL_API_KEY) {
    throw new Error("Configuration DHL manquante.");
  }

  const response = await axios.get(`${getCarrierBaseUrl("dhl")}/rates`, {
    headers: {
      "DHL-API-Key": process.env.DHL_API_KEY,
      "Content-Type": "application/json",
    },
    params: {
      originCountryCode: quote.sender.countryCode,
      originPostalCode: quote.sender.postalCode,
      destinationCountryCode: quote.recipient.countryCode,
      destinationPostalCode: quote.recipient.postalCode,
      weight: quote.parcel.weightKg,
    },
    timeout: 8000,
  });

  const products = Array.isArray(response.data?.products) ? response.data.products : [];
  if (products.length === 0) {
    throw new Error("DHL n'a retourne aucune offre.");
  }

  return products.slice(0, 2).map((product: any) => ({
    carrier: "dhl" as CarrierId,
    provider: CARRIER_CONFIG.dhl.name,
    service: product.productName || "DHL Service",
    serviceCode: product.productCode || "dhl_live",
    description: "Tarif retourne par DHL.",
    priceTTC: Number(product.totalPrice?.[0]?.price || 0),
    priceHT: Number((Number(product.totalPrice?.[0]?.price || 0) / 1.2).toFixed(2)),
    estimatedDays: Number(product.deliveryCapabilities?.estimatedDeliveryDateAndTime?.totalTransitDays || 2),
    deliveryDate:
      product.deliveryCapabilities?.estimatedDeliveryDateAndTime?.estimatedDeliveryDateTime || null,
    currency: "EUR" as const,
    billableWeightKg: getBillableWeight(quote.parcel),
    trackingSupported: true,
    source: "live" as const,
  }));
}

async function getLiveColissimoRates(quote: ShipmentQuoteRequest) {
  if (!process.env.COLISSIMO_CONTRACT || !process.env.COLISSIMO_PASSWORD) {
    throw new Error("Configuration Colissimo manquante.");
  }

  const payload = {
    contractNumber: process.env.COLISSIMO_CONTRACT,
    password: process.env.COLISSIMO_PASSWORD,
    sender: {
      address: {
        postalCode: quote.sender.postalCode,
        city: quote.sender.city,
      },
    },
    addressee: {
      address: {
        postalCode: quote.recipient.postalCode,
        city: quote.recipient.city,
      },
    },
    parcel: {
      weight: quote.parcel.weightKg,
    },
  };

  const response = await axios.post(`${getCarrierBaseUrl("colissimo")}/getProductInter`, payload, {
    headers: {
      "Content-Type": "application/json",
    },
    timeout: 8000,
  });

  const offers = Array.isArray(response.data?.messages) ? response.data.messages : [];
  if (offers.length === 0) {
    throw new Error("Colissimo n'a retourne aucune offre.");
  }

  return offers.map((offer: any) => ({
    carrier: "colissimo" as CarrierId,
    provider: CARRIER_CONFIG.colissimo.name,
    service: offer.label || "Colissimo",
    serviceCode: offer.productCode || "colissimo_live",
    description: "Tarif retourne par Colissimo.",
    priceTTC: Number(offer.price || 0),
    priceHT: Number((Number(offer.price || 0) / 1.2).toFixed(2)),
    estimatedDays: Number(offer.deliveryTime || 3),
    deliveryDate: calculateDeliveryDate(Number(offer.deliveryTime || 3)),
    currency: "EUR" as const,
    billableWeightKg: getBillableWeight(quote.parcel),
    trackingSupported: true,
    source: "live" as const,
  }));
}

async function getLiveChronopostRates(quote: ShipmentQuoteRequest) {
  if (!hasCarrierCredentials("chronopost")) {
    throw new Error("Configuration Chronopost manquante.");
  }

  const payload = {
    accountNumber: process.env.CHRONOPOST_ACCOUNT_NUMBER,
    password: process.env.CHRONOPOST_PASSWORD,
    apiKey: process.env.CHRONOPOST_API_KEY,
    shipperZipCode: quote.sender.postalCode,
    shipperCountry: quote.sender.countryCode,
    recipientZipCode: quote.recipient.postalCode,
    recipientCountry: quote.recipient.countryCode,
    weight: quote.parcel.weightKg,
    dimensions: {
      length: quote.parcel.lengthCm,
      width: quote.parcel.widthCm,
      height: quote.parcel.heightCm,
    },
  };

  const response = await axios.post(`${getCarrierBaseUrl("chronopost")}/quickcost`, payload, {
    headers: {
      "Content-Type": "application/json",
      ...(process.env.CHRONOPOST_API_KEY
        ? { "x-api-key": process.env.CHRONOPOST_API_KEY }
        : {}),
    },
    timeout: 8000,
  });

  const offers = Array.isArray(response.data?.offers)
    ? response.data.offers
    : Array.isArray(response.data?.services)
      ? response.data.services
      : [];

  if (offers.length === 0) {
    throw new Error("Chronopost n'a retourne aucune offre.");
  }

  return offers.slice(0, 2).map((offer: any) => ({
    carrier: "chronopost" as CarrierId,
    provider: CARRIER_CONFIG.chronopost.name,
    service: offer.label || offer.productName || "Chronopost Service",
    serviceCode: offer.code || offer.productCode || "chronopost_live",
    description: "Tarif retourne par Chronopost.",
    priceTTC: Number(offer.priceTTC || offer.totalPrice || offer.price || 0),
    priceHT: Number((Number(offer.priceTTC || offer.totalPrice || offer.price || 0) / 1.2).toFixed(2)),
    estimatedDays: Number(offer.estimatedDays || offer.deliveryTime || 1),
    deliveryDate: offer.deliveryDate || calculateDeliveryDate(Number(offer.estimatedDays || 1)),
    currency: "EUR" as const,
    billableWeightKg: getBillableWeight(quote.parcel),
    trackingSupported: true,
    source: "live" as const,
  }));
}

async function createMockLabel(input: ShipmentLabelInput, carrier: CarrierId) {
  const trackingNumber = generateMockTrackingNumber(carrier);
  const labelLines = [
    `Expedition ${carrier.toUpperCase()}`,
    `Commande: ${input.orderId}`,
    `Tracking: ${trackingNumber}`,
    `Service: ${input.service}`,
    `Destinataire: ${input.recipient.firstName} ${input.recipient.lastName}`,
    `${input.recipient.address}`,
    `${input.recipient.postalCode} ${input.recipient.city} ${input.recipient.countryCode}`,
    `Poids: ${input.parcel.weightKg} kg`,
  ];

  const pdfBuffer = buildSimplePdf(labelLines);
  await mkdir(DEFAULT_LABEL_DIR, { recursive: true });
  const filename = `label_${input.orderId}_${carrier}.pdf`;
  const filepath = path.join(DEFAULT_LABEL_DIR, filename);
  await writeFile(filepath, pdfBuffer);

  return {
    trackingNumber,
    labelPath: filepath,
    labelUrl: `/labels/${filename}`,
    carrier,
    generatedAt: new Date().toISOString(),
    source: "mock" as const,
  };
}

function buildSimplePdf(lines: string[]) {
  const sanitizedLines = lines.map((line) => line.replace(/[()\\]/g, ""));
  const content = sanitizedLines
    .map((line, index) => `BT /F1 12 Tf 50 ${760 - index * 20} Td (${line}) Tj ET`)
    .join("\n");

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Count 1 /Kids [3 0 R] >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  const header = "%PDF-1.4\n";
  let body = "";
  const offsets = [0];

  for (const object of objects) {
    offsets.push(header.length + body.length);
    body += object;
  }

  const xrefPosition = header.length + body.length;
  const xref = [
    `xref\n0 ${objects.length + 1}\n`,
    "0000000000 65535 f \n",
    ...offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`),
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPosition}\n%%EOF`,
  ].join("");

  return Buffer.from(`${header}${body}${xref}`);
}

function buildTrackingFromOrder(carrier: CarrierId, trackingNumber: string): TrackingResult | null {
  const order = getOrderByTrackingNumber(carrier, trackingNumber);
  if (!order) {
    return null;
  }

  const latestEvent = order.deliveryHistory[0];
  const events = order.deliveryHistory.map((event) => ({
    code: event.status,
    label: event.statusLabel,
    location: event.location,
    timestamp: event.timestamp,
  }));

  return {
    carrier,
    trackingNumber,
    status: latestEvent?.status || order.deliveryStatus || "label_created",
    statusLabel: latestEvent?.statusLabel || order.shippingLabel,
    location: latestEvent?.location || null,
    timestamp: latestEvent?.timestamp || order.updatedAt,
    events,
    source: "mock",
  };
}

function buildFallbackTracking(carrier: CarrierId, trackingNumber: string): TrackingResult {
  return {
    carrier,
    trackingNumber,
    status: "in_transit",
    statusLabel: "En cours d'acheminement",
    location: "Hub logistique",
    timestamp: new Date().toISOString(),
    events: [
      {
        code: "in_transit",
        label: "Colis en preparation de livraison",
        location: "Hub logistique",
        timestamp: new Date().toISOString(),
      },
    ],
    source: "mock",
  };
}

function getNextShipmentStatus(currentStatus: string | null): ShipmentStatus {
  const sequence: ShipmentStatus[] = [
    "label_created",
    "shipped",
    "in_transit",
    "out_for_delivery",
    "delivered",
  ];

  if (!currentStatus || currentStatus === "pending") {
    return "label_created";
  }

  const index = sequence.indexOf(currentStatus as ShipmentStatus);
  return index < 0 || index === sequence.length - 1 ? "delivered" : sequence[index + 1];
}

// Creer une expedition pour une commande payee, avec etiquette, numero de suivi et evenement initial.
export async function createShipmentForOrder(order: OrderRecord) {
  const carrier = isCarrierId(order.carrier) ? order.carrier : DEFAULT_CARRIER;
  const service = order.serviceLevel || CARRIER_CONFIG[carrier].services[0]?.code || "standard";
  const recipientName = order.id.slice(0, 8);
  const weightKg = Math.max(
    0.1,
    Number(order.items.reduce((sum, item) => sum + item.quantity * DEFAULT_ITEM_WEIGHT_KG, 0).toFixed(2))
  );

  const label = await generateShippingLabel({
    orderId: order.id,
    carrier,
    service,
    sender: {
      company: process.env.LOGISTICS_SENDER_COMPANY || "HighTech Store",
      address: process.env.LOGISTICS_SENDER_ADDRESS || "10 Rue du Commerce",
      city: process.env.LOGISTICS_SENDER_CITY || "Paris",
      postalCode: process.env.LOGISTICS_SENDER_POSTAL_CODE || "75001",
      countryCode: process.env.LOGISTICS_SENDER_COUNTRY || "FR",
      email: process.env.LOGISTICS_SENDER_EMAIL || "logistics@example.com",
    },
    recipient: {
      firstName: "Client",
      lastName: recipientName,
      address: order.postalCode ? `${order.postalCode} ${order.destinationCountry}` : "Adresse cliente",
      city: order.destinationCountry === "MA" ? "Casablanca" : "Paris",
      postalCode: order.postalCode,
      countryCode: order.destinationCountry,
      email: "client@example.com",
    },
    parcel: {
      weightKg,
    },
  });

  attachShipmentToOrder({
    orderId: order.id,
    trackingNumber: label.trackingNumber,
    carrier: label.carrier,
    labelUrl: label.labelUrl,
    shipped: false,
  });

  const event: DeliveryHistoryEvent = {
    eventId: `shipment-${label.trackingNumber}-${Date.now()}`,
    carrier: label.carrier,
    status: "label_created",
    statusLabel: getDeliveryStatusLabel("label_created"),
    location: "Centre d'expedition",
    timestamp: new Date().toISOString(),
  };

  addDeliveryEvent(order.id, event);
  invalidateTrackingCache(label.carrier, label.trackingNumber);

  return label;
}

export function invalidateTrackingCache(carrier: CarrierId, trackingNumber: string) {
  trackingCache.delete(`${carrier}:tracking:${trackingNumber}`);
}

// Fait avancer la commande d'un statut logistique a l'autre pour la demonstration.
export async function simulateDeliveryForOrder(orderId: string) {
  const order = getOrderById(orderId);
  if (!order) {
    throw new Error("Commande introuvable pour simulation.");
  }

  if (!order.trackingNumber || !isCarrierId(order.carrier)) {
    throw new Error("Commande non expédie ou transporteur invalide.");
  }

  if (order.deliveryStatus === "delivered") {
    throw new Error("La commande est deja livree. Aucun statut supplementaire disponible.");
  }

  const nextStatus = getNextShipmentStatus(order.deliveryStatus);
  const event: DeliveryHistoryEvent = {
    eventId: `delivery-${order.id}-${nextStatus}-${Date.now()}`,
    carrier: order.carrier,
    status: nextStatus,
    statusLabel: getDeliveryStatusLabel(nextStatus),
    location:
      nextStatus === "in_transit"
        ? "Hub logistique"
        : nextStatus === "out_for_delivery"
        ? "Centre de distribution local"
        : nextStatus === "delivered"
        ? "Adresse du client"
        : "Centre d'expedition",
    timestamp: new Date().toISOString(),
  };

  addDeliveryEvent(order.id, event);
  invalidateTrackingCache(order.carrier, order.trackingNumber);

  return {
    order,
    event,
  };
}

export async function withRetry<T>(operation: () => Promise<T>, retries = 2, delayMs = 300) {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === retries) {
        break;
      }

      await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
    }
  }

  throw lastError;
}

export function createCarrierClient(carrier: CarrierId): CarrierClient {
  const config = CARRIER_CONFIG[carrier];

  const getRates = async (quote: ShipmentQuoteRequest) => {
    const cacheKey = `${carrier}:rates:${hashCacheKey(quote)}`;
    const cached = getCachedValue(rateCache, cacheKey);
    if (cached) {
      return cached;
    }

    let rates: ShipmentQuoteResponse[];

    // Live APIs are opt-in. Missing credentials or provider errors always fall
    // back to deterministic mock rates so the checkout never crashes locally.
    if (!LOGISTICS_MOCK_MODE && hasCarrierCredentials(carrier)) {
      try {
        if (carrier === "ups") {
          rates = await getLiveUPSRates(quote);
        } else if (carrier === "dhl") {
          rates = await getLiveDHLRates(quote);
        } else if (carrier === "colissimo") {
          rates = await getLiveColissimoRates(quote);
        } else {
          rates = await getLiveChronopostRates(quote);
        }
      } catch {
        rates = simulateRatesForCarrier(carrier, quote);
      }
    } else {
      rates = simulateRatesForCarrier(carrier, quote);
    }

    setCachedValue(rateCache, cacheKey, rates, 10 * 60 * 1000);
    return rates;
  };

  const createLabel = async (input: ShipmentLabelInput) => {
    // The carrier-specific label contract is isolated here. Real label calls can
    // replace this mock per carrier without changing the checkout or API routes.
    return createMockLabel(input, carrier);
  };

  const trackShipment = async (trackingNumber: string) => {
    const cacheKey = `${carrier}:tracking:${trackingNumber}`;
    const cached = getCachedValue(trackingCache, cacheKey);
    if (cached) {
      return cached;
    }

    const tracking =
      buildTrackingFromOrder(carrier, trackingNumber) ??
      buildFallbackTracking(carrier, trackingNumber);

    const ttlMs = tracking.status === "delivered" ? 24 * 60 * 60 * 1000 : 5 * 60 * 1000;
    setCachedValue(trackingCache, cacheKey, tracking, ttlMs);
    return tracking;
  };

  return {
    carrier,
    config,
    getRates,
    createLabel,
    trackShipment,
    generateLabel: createLabel,
    track: trackShipment,
  };
}

export function createTransporter(carrier: CarrierId) {
  return createCarrierClient(carrier);
}

export async function getAllRates(quote: ShipmentQuoteRequest) {
  const carriers: CarrierId[] = ["colissimo", "chronopost", "ups", "dhl"];
  const results = await Promise.allSettled(
    carriers.map((carrier) => withRetry(() => createTransporter(carrier).getRates(quote)))
  );

  return results
    .filter((result): result is PromiseFulfilledResult<ShipmentQuoteResponse[]> => result.status === "fulfilled")
    .flatMap((result) => result.value)
    .sort((a, b) => a.priceTTC - b.priceTTC);
}

export async function calculateShippingOptions(
  request: ShippingEstimateRequest
): Promise<ShippingEstimate[]> {
  const quote = buildQuoteFromCart(request);
  const rates = await getAllRates(quote);

  return rates.map((rate) => ({
    id: `${rate.carrier}:${rate.serviceCode}`,
    carrier: rate.carrier,
    service: rate.service,
    provider: rate.provider,
    label: rate.service,
    description: rate.description,
    deliveryEstimate: `${rate.estimatedDays} jour${rate.estimatedDays > 1 ? "s" : ""} ouvres`,
    price: rate.priceTTC,
    currency: "EUR",
    estimatedDays: rate.estimatedDays,
    deliveryDate: rate.deliveryDate,
    billableWeightKg: rate.billableWeightKg,
    trackingSupported: rate.trackingSupported,
    source: rate.source,
  }));
}

export async function findShippingOptionById(
  request: ShippingEstimateRequest,
  shippingMethodId: string
) {
  const options = await calculateShippingOptions(request);
  return options.find((option) => option.id === shippingMethodId) ?? null;
}

export async function generateShippingLabel(input: ShipmentLabelInput) {
  return createTransporter(input.carrier).createLabel(input);
}

export async function trackParcel(carrier: CarrierId, trackingNumber: string) {
  return createTransporter(carrier).trackShipment(trackingNumber);
}
