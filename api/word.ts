type RequestLike = {
  method?: string;
  query: Record<string, string | string[] | undefined>;
};

type ResponseLike = {
  setHeader(name: string, value: string): void;
  status(code: number): ResponseLike;
  send(body: string): void;
};

const SITE_URL = "https://sheng.b7.co.ke";
const APPWRITE_ENDPOINT = "https://sgp.cloud.appwrite.io/v1";
const APPWRITE_PROJECT_ID = "695fa78500123148c6ff";
const DATABASE_ID = "696c7dc0000d7998f391";
const COLLECTION_ID = "sheng";
const DEFAULT_IMAGE = SITE_URL + "/assets/images/sheng.png";

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function appwriteQuery(method: string, attribute: string, value: string): string {
  return encodeURIComponent(JSON.stringify({ method, attribute, values: [value] }));
}

async function findWord(word: string): Promise<Record<string, unknown> | null> {
  const base = APPWRITE_ENDPOINT + "/databases/" + DATABASE_ID +
    "/collections/" + COLLECTION_ID + "/documents";
  const headers = { "X-Appwrite-Project": APPWRITE_PROJECT_ID };

  for (const query of [
    appwriteQuery("equal", "word", word),
    appwriteQuery("contains", "aliases", word),
  ]) {
    const response = await fetch(base + "?queries[]=" + query + "&limit=1", { headers });
    if (!response.ok) throw new Error("Appwrite lookup failed (" + response.status + ")");
    const payload = await response.json() as { documents?: Array<Record<string, unknown>> };
    if (payload.documents?.[0]) return payload.documents[0];
  }
  return null;
}

function setMeta(
  html: string,
  attribute: "name" | "property",
  key: string,
  tag: string,
): string {
  const escapedKey = key.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&");
  const pattern = new RegExp(
    "<meta\\b(?=[^>]*\\b" + attribute + "=[\\"']" + escapedKey + "[\\"'])[^>]*>",
    "i",
  );
  return pattern.test(html)
    ? html.replace(pattern, tag)
    : html.replace("</head>", "  " + tag + "\n</head>");
}

function meta(attribute: "name" | "property", key: string, value: string): string {
  return '<meta ' + attribute + '="' + key + '" content="' + escapeHtml(value) + '">';
}

function applyWordMetadata(
  html: string,
  word: string,
  english: string,
  swahili: string,
  meaning: string,
  canonicalUrl: string,
): string {
  const title = word + " Meaning in Sheng | Sheng";
  const description = (
    "Discover what " + word + " means in Kenyan Sheng. English: " +
    english + ". " + meaning + " Swahili: " + swahili + "."
  ).slice(0, 300);

  html = html.replace(/<title>[^<]*<\/title>/i, "<title>" + escapeHtml(title) + "</title>");
  html = html.replace(
    /<link(?=[^>]*\brel=["']canonical["'])[^>]*>/i,
    '<link rel="canonical" href="' + escapeHtml(canonicalUrl) + '">',
  );

  const tags = [
    meta("name", "description", description),
    meta("property", "og:type", "article"),
    meta("property", "og:site_name", "Sheng"),
    meta("property", "og:title", title),
    meta("property", "og:description", description),
    meta("property", "og:url", canonicalUrl),
    meta("property", "og:image", DEFAULT_IMAGE),
    meta("property", "og:image:secure_url", DEFAULT_IMAGE),
    meta("property", "og:image:alt", "Sheng dictionary entry: " + word),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:title", title),
    meta("name", "twitter:description", description),
    meta("name", "twitter:image", DEFAULT_IMAGE),
    meta("name", "robots", "index, follow, max-image-preview:large"),
  ];

  for (const tag of tags) {
    const match = tag.match(/<meta (name|property)="([^"]+)"/);
    if (match) html = setMeta(html, match[1] as "name" | "property", match[2], tag);
  }

  const schema = {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: word,
    description: meaning,
    url: canonicalUrl,
    inLanguage: "en-KE",
    inDefinedTermSet: {
      "@type": "DefinedTermSet",
      name: "Kenyan Sheng Dictionary",
      url: SITE_URL + "/catalogue",
    },
  };
  const jsonLd = JSON.stringify(schema).replace(/</g, "\\u003c");
  return html.replace(
    "</head>",
    '<script type="application/ld+json">' + jsonLd + "</script>\n</head>",
  );
}

export default async function handler(req: RequestLike, res: ResponseLike) {
  if (req.method && req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    res.status(405).send("Method not allowed");
    return;
  }

  const rawWord = Array.isArray(req.query.word) ? req.query.word[0] : req.query.word;
  const requestedWord = (rawWord ?? "").trim().toLowerCase();
  if (!requestedWord || requestedWord.length > 100) {
    res.status(400).send("A valid Sheng word is required.");
    return;
  }

  try {
    const results = await Promise.all([
      fetch(SITE_URL + "/index.html"),
      findWord(requestedWord),
    ]);
    const shellResponse = results[0];
    const document = results[1];
    if (!shellResponse.ok) throw new Error("Could not load the application HTML shell.");

    let html = await shellResponse.text();
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=3600");

    if (!document) {
      html = html
        .replace(/<title>[^<]*<\/title>/i, "<title>Sheng Word Not Found | Sheng</title>")
        .replace("</head>", '<meta name="robots" content="noindex, nofollow">\n</head>');
      res.status(404).send(html);
      return;
    }

    const word = String(document.word ?? requestedWord).trim();
    const english = String(document.english ?? "Meaning not yet added").trim();
    const swahili = String(document.swahili ?? "Tafsiri haijaongezwa bado").trim();
    const meaning = String(document.englishMeaning ?? english).trim();
    const canonicalUrl = SITE_URL + "/word/" + encodeURIComponent(word);

    html = applyWordMetadata(html, word, english, swahili, meaning, canonicalUrl);
    res.status(200).send(html);
  } catch (error) {
    console.error("Sheng social metadata handler failed:", error);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.status(200).send(
      '<!doctype html><html lang="en-KE"><head><meta charset="utf-8">' +
      '<title>Sheng — Kenyan Sheng Dictionary</title>' +
      '<meta name="description" content="Explore the Kenyan Sheng dictionary.">' +
      '<meta property="og:title" content="Sheng — Kenyan Sheng Dictionary">' +
      '<meta property="og:image" content="' + DEFAULT_IMAGE + '">' +
      '</head><body><div id="root"></div>' +
      '<script type="module" src="/src/main.tsx"></script></body></html>',
    );
  }
}
