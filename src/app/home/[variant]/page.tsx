import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import HomeClient from "@/components/home/HomeClient";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  buildBreadcrumbJsonLd,
  buildHomePageMetadata,
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
  siteConfig,
} from "@/lib/seo";
import { isHomeVariant, type HomeVariant } from "@/lib/experiments";
import {
  DEFAULT_PERSONALIZATION_CONTEXT,
  parseViewedProducts,
  type DeviceType,
  type PersonalizationContext,
  type VisitorType,
} from "@/lib/personalization";

export const revalidate = 3600;

export const metadata: Metadata = buildHomePageMetadata();

type HomeVariantPageProps = {
  params: Promise<{
    variant: string;
  }>;
};

export async function generateStaticParams() {
  return [{ variant: "a" }, { variant: "b" }];
}

function readPersonalizationFromHeaders(requestHeaders: Headers): PersonalizationContext {
  const deviceType = requestHeaders.get("x-device-type");
  const visitorType = requestHeaders.get("x-visitor-type");
  const userSegment = requestHeaders.get("x-user-segment");
  const preferredCategory = requestHeaders.get("x-preferred-category");

  return {
    preferredCategory: preferredCategory || null,
    viewedProductIds: parseViewedProducts(requestHeaders.get("x-viewed-products")),
    userSegment: userSegment || DEFAULT_PERSONALIZATION_CONTEXT.userSegment,
    deviceType:
      deviceType === "mobile" || deviceType === "desktop"
        ? (deviceType as DeviceType)
        : DEFAULT_PERSONALIZATION_CONTEXT.deviceType,
    visitorType:
      visitorType === "new" || visitorType === "returning"
        ? (visitorType as VisitorType)
        : DEFAULT_PERSONALIZATION_CONTEXT.visitorType,
  };
}

export default async function HomeVariantPage({ params }: HomeVariantPageProps) {
  const { variant } = await params;

  if (!isHomeVariant(variant)) {
    notFound();
  }

  const requestHeaders = await headers();
  const personalization = readPersonalizationFromHeaders(requestHeaders);

  return (
    <>
      <JsonLd data={buildOrganizationJsonLd()} />
      <JsonLd data={buildWebsiteJsonLd()} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Accueil", item: siteConfig.siteUrl },
        ])}
      />
      <HomeClient
        variant={variant as HomeVariant}
        trackExperiment
        personalization={personalization}
      />
    </>
  );
}
