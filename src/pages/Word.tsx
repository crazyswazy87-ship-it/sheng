import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import SEO from "../components/SEO";
import { getWordByName, type ShengWordDocument } from "../appwrite/api";
import "./Word.css";

interface WordPageState {
  requestedWord: string;
  loading: boolean;
  data: ShengWordDocument | null;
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
  const { word = "" } = useParams<{ word: string }>();
  const normalizedWord = decodeWord(word).toLowerCase();
  const [pageState, setPageState] = useState<WordPageState>(EMPTY_STATE);

  useEffect(() => {
    let active = true;

    const loadWord = async () => {
      if (!normalizedWord) {
        if (active) {
          setPageState({ requestedWord: word, loading: false, data: null });
        }
        return;
      }

      try {
        const result = await getWordByName(normalizedWord);
        if (active) {
          setPageState({
            requestedWord: word,
            loading: false,
            data: result,
          });
        }
      } catch (error: unknown) {
        console.error("Failed to load Sheng word:", error);
        if (active) {
          setPageState({ requestedWord: word, loading: false, data: null });
        }
      }
    };

    void loadWord();
    return () => {
      active = false;
    };
  }, [normalizedWord, word]);

  const current = pageState.requestedWord === word;
  const loading = !current || pageState.loading;
  const shengWord = current ? pageState.data : null;

  if (loading) {
    return (
      <main className="sheng-word-page sheng-word-loading">
        <div className="word-loading-mark">S<span>.</span></div>
        <p>Looking up the streets...</p>
      </main>
    );
  }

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
          <div className="word-page-shell">
            <nav className="word-breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Sheng</Link><span>/</span><Link to="/catalogue">Dictionary</Link>
            </nav>
            <section className="word-not-found">
              <span className="word-eyebrow">DICTIONARY LOOKUP</span>
              <h1>No street record found.</h1>
              <p>We couldn't find that word in the Sheng dictionary.</p>
              <Link className="word-primary-link" to="/catalogue">Explore the dictionary <span>↗</span></Link>
            </section>
          </div>
        </main>
      </>
    );
  }

  const displayWord = (shengWord.word ?? normalizedWord).trim();
  const canonicalWord = displayWord.toLowerCase();
  if (normalizedWord !== canonicalWord) {
    return <Navigate to={`/word/${encodeURIComponent(displayWord)}`} replace />;
  }

  const english = shengWord.english?.trim() || "Meaning not yet added";
  const swahili = shengWord.swahili?.trim() || "Tafsiri haijaongezwa bado";
  const englishMeaning = shengWord.englishMeaning?.trim() || english;
  const swahiliMeaning = shengWord.swahiliMeaning?.trim() || swahili;
  const aliases = [...new Set(
    (Array.isArray(shengWord.aliases) ? shengWord.aliases : [])
      .filter((alias): alias is string => typeof alias === "string")
      .map((alias) => alias.trim())
      .filter((alias) => alias.length > 0 && alias.toLowerCase() !== canonicalWord)
  )];

  const canonicalPath = `/word/${encodeURIComponent(displayWord)}`;
  const canonicalUrl = `${SITE_URL}${canonicalPath}`;
  const description = `Discover what ${displayWord} means in Kenyan Sheng. English: ${english}. ${englishMeaning} Swahili: ${swahili}.`;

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
      inDefinedTermSet: {
        "@type": "DefinedTermSet",
        name: "Kenyan Sheng Dictionary",
        url: `${SITE_URL}/catalogue`,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Sheng Dictionary", item: `${SITE_URL}/catalogue` },
        { "@type": "ListItem", position: 3, name: displayWord, item: canonicalUrl },
      ],
    },
  ];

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
          `what does ${displayWord} mean`,
          english,
          swahili,
          ...aliases,
        ]}
        structuredData={structuredData}
      />

      <main className="sheng-word-page">
        <div className="word-page-shell">
          <nav className="word-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Sheng</Link><span>/</span>
            <Link to="/catalogue">Dictionary</Link><span>/</span>
            <span aria-current="page">{displayWord}</span>
          </nav>

          <header className="word-hero">
            <div className="word-hero-copy">
              <span className="word-eyebrow"><span className="word-live-dot" /> THE SHENG DICTIONARY</span>
              <h1>{displayWord}<span className="word-title-period">.</span></h1>
              <p className="word-hero-subtitle">A word from the streets. A meaning worth knowing.</p>
              <div className="word-translation-pills">
                <span><small>ENGLISH</small>{english}</span>
                <span><small>SWAHILI</small>{swahili}</span>
              </div>
            </div>
            <div className="word-hero-index" aria-hidden="true">
              <span className="sheng-wordmark" aria-label="Sheng"><span>S</span><span>H</span><span>E</span><span>N</span><span>G</span></span>
              <strong>S.</strong>
              <small>READING THE STREETS</small>
            </div>
          </header>

          <div className="word-content-grid">
            <div className="word-main-column">
              <section className="word-definition-card">
                <div className="word-section-kicker"><span>01</span> THE MEANING</div>
                <h2>What does <em>{displayWord}</em> mean?</h2>
                <p>{englishMeaning}</p>
              </section>

              <section className="word-definition-card word-swahili-card">
                <div className="word-section-kicker"><span>02</span> TAFSIRI YA KISWAHILI</div>
                <h2>{displayWord} <em>kwa Kiswahili</em></h2>
                <p>{swahiliMeaning}</p>
              </section>
            </div>

            <aside className="word-side-column">
              <section className="word-detail-card">
                <span className="word-card-label">WORD DETAILS</span>
                <div className="word-detail-row"><span>Category</span><strong>{shengWord.category || "General"}</strong></div>
                <div className="word-detail-row"><span>Language</span><strong>Kenyan Sheng</strong></div>
                {typeof shengWord.popularity === "number" && (
                  <div className="word-detail-row"><span>Popularity</span><strong>{shengWord.popularity.toLocaleString()}</strong></div>
                )}
              </section>

              {aliases.length > 0 && (
                <section className="word-detail-card word-alias-card">
                  <span className="word-card-label">ALSO KNOWN AS</span>
                  <h2>Other words for <em>{english}</em></h2>
                  <div className="word-alias-list">
                    {aliases.map((alias) => (
                      <Link key={alias} to={`/word/${encodeURIComponent(alias)}`}>
                        {alias}<span>↗</span>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </aside>
          </div>

          <section className="word-about">
            <span className="word-section-kicker"><span>03</span> LANGUAGE IN MOTION</span>
            <div>
              <h2>Sheng is always <em>evolving.</em></h2>
              <p>Meanings can shift with location, context and generation. Sheng documents Kenya's living vocabulary, one word at a time.</p>
            </div>
            <Link to="/catalogue">Explore more words <span>↗</span></Link>
          </section>

          <footer className="word-page-footer">
            <Link to="/" className="word-footer-brand"><span className="sheng-wordmark" aria-label="Sheng"><span>S</span><span>H</span><span>E</span><span>N</span><span>G</span></span><span className="sheng-wordmark-dot">.</span></Link>
            <span>✦ READING THE STREETS</span>
            <Link to="/catalogue">THE DICTIONARY ↗</Link>
          </footer>
        </div>
      </main>
    </>
  );
};

export default Word;
