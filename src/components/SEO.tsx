
import { Helmet } from "react-helmet-async";

interface SEOProps {
  title: string;
  description: string;
  path?: string;
  type?: "website" | "article";
  image?: string;
  imageAlt?: string;
  keywords?: string[];
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
  noIndex?: boolean;
}

const SITE_URL = "https://sheng.b7.co.ke";

const DEFAULT_IMAGE = "/assets/images/sheng.png";

export default function SEO({
  title,
  description,
  path = "/",
  type = "website",
  image = DEFAULT_IMAGE,
  imageAlt = "Sheng — Kenyan Sheng Dictionary",
  keywords = [],
  structuredData,
  noIndex = false,
}: SEOProps) {
  // Normalize canonical URL
  const normalizedPath = path.startsWith("/")
    ? path
    : `/${path}`;

  const canonicalUrl = new URL(normalizedPath, SITE_URL);

  // Canonical URLs should not contain tracking parameters or fragments
  canonicalUrl.search = "";
  canonicalUrl.hash = "";

  if (
    canonicalUrl.pathname !== "/" &&
    canonicalUrl.pathname.endsWith("/")
  ) {
    canonicalUrl.pathname = canonicalUrl.pathname.slice(0, -1);
  }

  const url = canonicalUrl.toString();

  // Always generate absolute image URLs
  const imageUrl = new URL(image, SITE_URL).toString();

  // Default SEO keywords
  const keywordContent = [
    "Sheng",
    "Kenyan Sheng",
    "Sheng dictionary",
    "Sheng meanings",
    "Sheng translations",
    "Kenyan slang",
    "Kenya street language",
    "Swahili slang",
    "Sheng words",
    ...keywords,
  ]
    .filter(Boolean)
    .join(", ");

  // Normalize structured data
  const schemas = structuredData
    ? Array.isArray(structuredData)
      ? structuredData
      : [structuredData]
    : [];

  // Safely serialize JSON-LD
  const serializeSchema = (schema: Record<string, unknown>) =>
    JSON.stringify(schema).replace(/</g, "\\u003c");

  const robotsContent = noIndex
    ? "noindex, nofollow"
    : "index, follow, max-image-preview:large";

  return (
    <Helmet>
      {/* HTML */}
      <html lang="en-KE" />

      {/* BASIC SEO */}
      <title>{title}</title>

      <meta
        name="description"
        content={description}
      />

      <meta
        name="keywords"
        content={keywordContent}
      />

      <meta
        name="robots"
        content={robotsContent}
      />

      <meta
        name="googlebot"
        content={robotsContent}
      />

      <link
        rel="canonical"
        href={url}
      />

      {/* BRAND */}
      <meta
        name="application-name"
        content="Sheng"
      />

      <meta
        name="author"
        content="Sheng"
      />

      {/* OPEN GRAPH */}
      <meta
        property="og:type"
        content={type}
      />

      <meta
        property="og:url"
        content={url}
      />

      <meta
        property="og:title"
        content={title}
      />

      <meta
        property="og:description"
        content={description}
      />

      <meta
        property="og:image"
        content={imageUrl}
      />

      <meta
        property="og:image:secure_url"
        content={imageUrl}
      />

      <meta
        property="og:image:alt"
        content={imageAlt}
      />

      <meta
        property="og:site_name"
        content="Sheng"
      />

      <meta
        property="og:locale"
        content="en_KE"
      />

      {/* TWITTER / X */}
      <meta
        name="twitter:card"
        content="summary_large_image"
      />

      <meta
        name="twitter:title"
        content={title}
      />

      <meta
        name="twitter:description"
        content={description}
      />

      <meta
        name="twitter:image"
        content={imageUrl}
      />

      <meta
        name="twitter:image:alt"
        content={imageAlt}
      />

      {/* STRUCTURED DATA */}
      {schemas.map((schema, index) => (
        <script
          key={`structured-data-${index}`}
          type="application/ld+json"
        >
          {serializeSchema(schema)}
        </script>
      ))}
    </Helmet>
  );
}
