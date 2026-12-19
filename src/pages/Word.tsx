
import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  useParams,
} from "react-router-dom";

import SEO from "../components/SEO";
import { getWordByName } from "../appwrite/api";

interface ShengWord {
  word: string;
  english: string;
  swahili: string;
  englishMeaning: string;
  swahiliMeaning: string;
  category: string;
  aliases: string[];
  popularity: number;
}

interface WordPageState {
  requestedWord: string;
  loading: boolean;
  data: ShengWord | null;
}

const SITE_URL = "https://sheng.b7.co.ke";

const EMPTY_STATE: WordPageState = {
  requestedWord: "",
  loading: true,
  data: null,
};

const decodeWord = (value: string): string => {
  try {
    return decodeURIComponent(value).trim();
  } catch {
    return value.trim();
  }
};

const Word = () => {
  const { word } = useParams<{ word: string }>();

  const requestedWord = word ?? "";
  const normalizedWord = decodeWord(requestedWord).toLowerCase();

  const [pageState, setPageState] =
    useState<WordPageState>(EMPTY_STATE);

  /*
   * ==========================================
   * LOAD WORD FROM APPWRITE
   * ==========================================
   */

  useEffect(() => {
    let active = true;

    const loadWord = async () => {
      // Defer state updates outside the synchronous effect body.
      await Promise.resolve();

      if (!normalizedWord) {
        if (active) {
          setPageState({
            requestedWord,
            loading: false,
            data: null,
          });
        }
        return;
      }

      try {
        const result = await getWordByName(normalizedWord);

        if (active) {
          setPageState({
            requestedWord,
            loading: false,
            data: result
              ? (result as ShengWord)
              : null,
          });
        }
      } catch (error) {
        console.error(
          "Failed to load Sheng word:",
          error
        );

        if (active) {
          setPageState({
            requestedWord,
            loading: false,
            data: null,
          });
        }
      }
    };

    void loadWord();

    return () => {
      active = false;
    };
  }, [normalizedWord, requestedWord]);

  /*
   * ==========================================
   * LOADING STATE
   * ==========================================
   */

  // Prevent showing an old word during navigation.
  const isCurrentRequest =
    pageState.requestedWord === requestedWord;

  const loading =
    !isCurrentRequest || pageState.loading;

  if (loading) {
    return (
      <main className="sheng-word-page">
        <p>Loading Sheng word...</p>
      </main>
    );
  }

  const shengWord = pageState.data;

  /*
   * ==========================================
   * WORD NOT FOUND
   * ==========================================
   */

  if (!shengWord) {
    return (
      <>
        <SEO
          title="Sheng Word Not Found | Sheng"
          description="This Sheng word could not be found in the Kenyan Sheng dictionary."
          path={`/word/${encodeURIComponent(normalizedWord)}`}
          noIndex
        />

        <main className="sheng-word-page">
          <nav aria-label="Breadcrumb">
            <Link to="/">Sheng</Link>
            {" / "}
            <Link to="/catalogue">Dictionary</Link>
          </nav>

          <section>
            <h1>Sheng word not found</h1>

            <p>
              We couldn't find this word in the Sheng dictionary.
            </p>

            <Link to="/catalogue">
              Browse the Sheng dictionary
            </Link>
          </section>
        </main>
      </>
    );
  }

  /*
   * ==========================================
   * CANONICAL WORD
   * ==========================================
   */

  const displayWord = shengWord.word.trim();

  const canonicalWord = displayWord.toLowerCase();

  const isAlias = normalizedWord !== canonicalWord;

  /*
   * ==========================================
   * ALIAS REDIRECT
   * ==========================================
   */

  if (isAlias) {
    return (
      <Navigate
        to={`/word/${encodeURIComponent(displayWord)}`}
        replace
      />
    );
  }

  /*
   * ==========================================
   * SEO METADATA
   * ==========================================
   */

  const canonicalPath =
    `/word/${encodeURIComponent(displayWord)}`;

  const canonicalUrl = `${SITE_URL}${canonicalPath}`;

  const englishMeaning =
    shengWord.englishMeaning?.trim() ||
    shengWord.english;

  const swahiliMeaning =
    shengWord.swahiliMeaning?.trim() ||
    shengWord.swahili;

  const description =
    `Discover the meaning of ${displayWord} in Kenyan Sheng. ` +
    `${displayWord} means ${shengWord.english}. ` +
    `${englishMeaning} Learn its Swahili translation and usage ` +
    `in the Sheng dictionary.`;

  /*
   * ==========================================
   * ALIASES
   * ==========================================
   */

  const aliases = [
    ...new Set(
      (shengWord.aliases || [])
        .map((alias) => alias.trim())
        .filter(
          (alias) =>
            alias &&
            alias.toLowerCase() !== canonicalWord
        )
    ),
  ];

  /*
   * ==========================================
   * STRUCTURED DATA
   * ==========================================
   */

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "DefinedTerm",
      "@id": `${canonicalUrl}#definition`,

      name: displayWord,
      description: englishMeaning,
      url: canonicalUrl,
      inLanguage: "en-KE",
      alternateName: aliases,
      termCode: displayWord,

      inDefinedTermSet: {
        "@type": "DefinedTermSet",
        name: "Kenyan Sheng Dictionary",
        url: `${SITE_URL}/catalogue`,
      },

      subjectOf: {
        "@type": "WebPage",
        "@id": `${canonicalUrl}#webpage`,
      },
    },

    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${canonicalUrl}#webpage`,

      url: canonicalUrl,
      name: `${displayWord} Meaning in Sheng`,
      description,
      inLanguage: "en-KE",

      mainEntity: {
        "@id": `${canonicalUrl}#definition`,
      },

      isPartOf: {
        "@type": "WebSite",
        name: "Sheng",
        url: SITE_URL,
      },

      breadcrumb: {
        "@id": `${canonicalUrl}#breadcrumb`,
      },
    },

    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${canonicalUrl}#breadcrumb`,

      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: SITE_URL,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Sheng Dictionary",
          item: `${SITE_URL}/catalogue`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: displayWord,
          item: canonicalUrl,
        },
      ],
    },
  ];

  /*
   * ==========================================
   * PAGE
   * ==========================================
   */

  return (
    <>
      <SEO
        title={`${displayWord} Meaning in Sheng | Sheng`}
        description={description}
        path={canonicalPath}
        type="article"
        keywords={[
          `${displayWord} meaning`,
          `${displayWord} meaning in Sheng`,
          `${displayWord} Sheng meaning`,
          `${displayWord} Kenya`,
          `what does ${displayWord} mean`,
          `Sheng word ${displayWord}`,
          shengWord.english,
          shengWord.swahili,
          ...aliases,
        ]}
        structuredData={structuredData}
      />

      <main className="sheng-word-page">

        {/* BREADCRUMB */}

        <nav aria-label="Breadcrumb">
          <Link to="/">Sheng</Link>
          {" / "}

          <Link to="/catalogue">
            Sheng Dictionary
          </Link>

          {" / "}

          <span>{displayWord}</span>
        </nav>

        {/* DICTIONARY ENTRY */}

        <article>
          <header>
            <p>Sheng Dictionary</p>

            <h1>{displayWord}</h1>

            <p>
              <strong>English:</strong>{" "}
              {shengWord.english}
            </p>

            <p>
              <strong>Swahili:</strong>{" "}
              {shengWord.swahili}
            </p>
          </header>

          {/* ENGLISH MEANING */}

          <section>
            <h2>
              What does {displayWord} mean?
            </h2>

            <p>{englishMeaning}</p>
          </section>

          {/* SWAHILI MEANING */}

          <section>
            <h2>
              {displayWord} meaning in Swahili
            </h2>

            <p>{swahiliMeaning}</p>
          </section>

          {/* CATEGORY */}

          {shengWord.category && (
            <section>
              <h2>Sheng category</h2>
              <p>{shengWord.category}</p>
            </section>
          )}

          {/* ALIASES */}

          {aliases.length > 0 && (
            <section>
              <h2>
                Other Sheng words for {shengWord.english}
              </h2>

              <ul>
                {aliases.map((alias) => (
                  <li key={alias}>
                    <Link
                      to={`/word/${encodeURIComponent(alias)}`}
                    >
                      {alias}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* ABOUT */}

          <section>
            <h2>About this Sheng definition</h2>

            <p>
              Sheng is constantly evolving across Kenya.
              Meanings can vary depending on location,
              context, generation and everyday usage.
            </p>

            <p>
              Sheng documents Kenyan vocabulary to help
              people understand and keep up with Kenya's
              changing language.
            </p>
          </section>
        </article>
      </main>
    </>
  );
};

export default Word;
