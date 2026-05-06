import type { Metadata } from "next";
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

export default async function HomeVariantPage({ params }: HomeVariantPageProps) {
  const { variant } = await params;

  if (!isHomeVariant(variant)) {
    notFound();
  }

  return (
    <>
      <JsonLd data={buildOrganizationJsonLd()} />
      <JsonLd data={buildWebsiteJsonLd()} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Accueil", item: siteConfig.siteUrl },
        ])}
      />
      <HomeClient variant={variant as HomeVariant} trackExperiment />
    </>
  );
}
