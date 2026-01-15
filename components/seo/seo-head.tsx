"use client";

import Head from "next/head";
import { absoluteUrl, siteConfig } from "../../lib/seo";

export interface SEOHeadProps {
  title?: string;
  description?: string;
  canonicalPath?: string;
  canonicalUrl?: string;
  ogImage?: string;
  jsonLd?: object | object[];
  noIndex?: boolean;
  dnsPrefetch?: string[];
  preconnect?: string[];
  preloadImages?: string[];
  keywords?: string;
}

export default function SEOHead({
  title,
  description,
  canonicalPath,
  canonicalUrl,
  ogImage,
  jsonLd,
  noIndex,
  dnsPrefetch,
  preconnect,
  preloadImages,
  keywords
}: SEOHeadProps) {
  const finalTitle = title ? `${title} | ${siteConfig.name}` : siteConfig.defaultTitle;
  const finalDescription = description || siteConfig.defaultDescription;
  const finalCanonical = canonicalUrl
    ? canonicalUrl
    : canonicalPath
      ? absoluteUrl(canonicalPath)
      : siteConfig.baseUrl;

  let finalOgImage = ogImage || siteConfig.defaultOgImage;
  if (finalOgImage && !finalOgImage.startsWith("http")) {
    finalOgImage = absoluteUrl(finalOgImage);
  }

  const jsonLdContent = jsonLd ? JSON.stringify(jsonLd) : null;

  const uniqueLinks = (list: string[] | undefined | null) =>
    Array.from(new Set((list ?? []).map((x) => x.trim()).filter(Boolean)));

  const dnsPrefetchList = uniqueLinks(dnsPrefetch);
  const preconnectList = uniqueLinks(preconnect);
  const preloadImagesList = uniqueLinks(preloadImages);

  return (
    <Head>
      <title>{finalTitle}</title>
      <meta name="description" content={finalDescription} />
      {keywords && <meta name="keywords" content={keywords} />}
      <link rel="canonical" href={finalCanonical} />

      {dnsPrefetchList.map((href) => (
        <link key={`dns:${href}`} rel="dns-prefetch" href={href} />
      ))}
      {preconnectList.map((href) => (
        <link key={`preconnect:${href}`} rel="preconnect" href={href} />
      ))}
      {preloadImagesList.map((href) => (
        <link key={`preload:${href}`} rel="preload" as="image" href={href} />
      ))}

      <meta property="og:title" content={finalTitle} />
      <meta property="og:description" content={finalDescription} />
      <meta property="og:url" content={finalCanonical} />
      <meta property="og:site_name" content={siteConfig.name} />
      <meta property="og:type" content="website" />
      <meta property="og:image" content={finalOgImage} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={finalTitle} />
      <meta name="twitter:description" content={finalDescription} />
      <meta name="twitter:image" content={finalOgImage} />

      <meta name="robots" content={noIndex ? "noindex,follow" : "index,follow"} />
      {jsonLdContent && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdContent }}
        />
      )}
    </Head>
  );
}
