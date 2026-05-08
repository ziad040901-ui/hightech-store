import type { Metadata } from "next";
import HomeClient from "@/components/home/HomeClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { DEFAULT_PERSONALIZATION_CONTEXT } from "@/lib/personalization";
import {
  buildBreadcrumbJsonLd,
  buildHomePageMetadata,
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
  siteConfig,
} from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = buildHomePageMetadata();

export default function Home() {
  return (
    <>
      <JsonLd data={buildOrganizationJsonLd()} />
      <JsonLd data={buildWebsiteJsonLd()} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Accueil", item: siteConfig.siteUrl },
        ])}
      />
      <HomeClient variant="a" personalization={DEFAULT_PERSONALIZATION_CONTEXT} />
    </>
  );
}
