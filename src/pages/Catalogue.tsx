import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";

import SEO from "../components/SEO";
import { getWordsByCategory } from "../appwrite/api";
import "./Catalogue.css";

interface ShengWord {
  $id: string;
  word: string;
  english?: string;
  swahili?: string;
  englishMeaning?: string;
  swahiliMeaning?: string;
  category?: string;
  aliases?: string[];
}

const SITE_URL = "https://sheng.b7.co.ke";

const categories = [
  { id: "all", label: "All words" },
  { id: "people", label: "People" },
  { id: "relationships", label: "Relationships" },
  { id: "actions", label: "Actions" },
  { id: "emotions", label: "Emotions" },
  { id: "music", label: "Music" },
  { id: "greetings", label: "Greetings" },
  { id: "foods", label: "Food" },
  { id: "nature", label: "Nature" },
  { id: "numbers", label: "Numbers" },
  { id: "places", label: "Places" },
  { id: "general", label: "General" },
  { id: "languages", label: "Languages" },
  { id: "objects", label: "Objects" },
  { id: "movements", label: "Movements" },
  { id: "education", label: "Education" },
  { id: "transport", label: "Transport" },
  { id: "communication", label: "Communication" },
  { id: "clothing", label: "Clothing" },
  { id: "health", label: "Health" },
  { id: "currencies", label: "Currencies" },
  { id: "body", label: "Body" },
  { id: "beauty", label: "Beauty" },
  { id: "housing", label: "Housing" },
  { id: "entertainment", label: "Entertainment" },
  { id: "sounds", label: "Sounds" },
  { id: "time", label: "Time" },
  { id: "media", label: "Media" },
  { id: "appearance", label: "Appearance" },
  { id: "work", label: "Work" },
  { id: "animals", label: "Animals" },
  { id: "materials", label: "Materials" },
  { id: "household", label: "Household" },
  { id: "environment", label: "Environment" },
  { id: "accessories", label: "Accessories" },
  { id: "electronics", label: "Electronics" },
  { id: "sports", label: "Sports" },
  { id: "life", label: "Life" },
  { id: "insults", label: "Insults" },
  { id: "compliments", label: "Compliments" },
];

const featuredCategories = categories.slice(0, 9);

const normalize = (value: unknown) =>
  typeof value === "string" ? value.trim().toLowerCase().replace(/\s+/g, "-") : "";

const Catalogue = () => {
  const [activeCategory, setActiveCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [words, setWords] = useState<ShengWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;

    const loadWords = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const result = await getWordsByCategory("all");
        if (active) {
          const validWords = (Array.isArray(result) ? result : []).filter(
            (item): item is ShengWord =>
              Boolean(item && typeof item.word === "string" && item.word.trim())
          );
          setWords(validWords);
        }
      } catch (error) {
        console.error("Failed to load Sheng words:", error);
        if (active) {
          setWords([]);
          setLoadError(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadWords();
    return () => { active = false; };
  }, []);

  const filteredWords = useMemo(() => {
    const cleanQuery = query.trim().toLowerCase();
    return words.filter((item) => {
      const categoryMatch =
        activeCategory === "all" || normalize(item.category) === activeCategory;
      if (!categoryMatch) return false;
      if (!cleanQuery) return true;

      const searchable = [
        item.word,
        item.english,
        item.swahili,
        item.englishMeaning,
        item.swahiliMeaning,
        ...(Array.isArray(item.aliases) ? item.aliases : []),
      ].filter(Boolean).join(" ").toLowerCase();

      return searchable.includes(cleanQuery);
    });
  }, [words, activeCategory, query]);

  const activeCategoryLabel =
    categories.find((item) => item.id === activeCategory)?.label ?? "All words";

  const pageTitle = activeCategory === "all"
    ? "Sheng Dictionary – Kenyan Sheng Words & Meanings | Sheng"
    : `${activeCategoryLabel} in Sheng – Kenyan Sheng Dictionary | Sheng`;

  const pageDescription =
    "Explore Kenya's evolving Sheng language. Search words, discover meanings and translations, and learn the language of the streets.";

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${SITE_URL}/catalogue#collection`,
      name: pageTitle,
      description: pageDescription,
      url: `${SITE_URL}/catalogue`,
      inLanguage: "en-KE",
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: filteredWords.length,
        itemListElement: filteredWords.slice(0, 100).map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.word,
          url: `${SITE_URL}/word/${encodeURIComponent(item.word)}`,
        })),
      },
    },
  ];

  return (
    <>
      <SEO
        title={pageTitle}
        description={pageDescription}
        path="/catalogue"
        keywords={["Kenyan Sheng dictionary", "Sheng words and meanings", "Kenyan slang dictionary", "learn Sheng", activeCategoryLabel]}
        structuredData={structuredData}
      />

      <main className="catalogue-page">
        <div className="catalogue-shell">
          <nav className="catalogue-topbar" aria-label="Main navigation">
            <Link className="catalogue-home-link" to="/" aria-label="Back to Sheng home">
              <ArrowLeft size={16} />
              <span>Back to Sheng</span>
            </Link>
            <Link className="catalogue-brand" to="/" aria-label="Sheng home">
              SHENG<span>.</span>
            </Link>
            <span className="catalogue-top-note">READING THE STREETS</span>
          </nav>

          <header className="catalogue-hero">
            <div className="catalogue-hero-copy">
              <div className="catalogue-eyebrow"><span /> THE LIVING DICTIONARY</div>
              <h1>Explore the<br /><em>language of the streets.</em></h1>
              <p>Find the words, decode the meanings, and keep up with Kenya's ever-evolving Sheng.</p>
              <div className="catalogue-hero-meta">
                <span><BookOpen size={14} /> {words.length.toLocaleString()} words in the dictionary</span>
                <span><Sparkles size={14} /> Always evolving</span>
              </div>
            </div>
            <div className="catalogue-hero-mark" aria-hidden="true">
              <span>SHENG</span>
              <strong>S.</strong>
              <small>KENYA · EST. EVERY DAY</small>
            </div>
          </header>

          <section className="catalogue-explorer" aria-label="Explore Sheng words">
            <div className="catalogue-section-heading">
              <div>
                <span className="catalogue-kicker">THE WORD BANK</span>
                <h2>Find your word<span>.</span></h2>
              </div>
              <span className="catalogue-result-count">
                {loading ? "Loading dictionary…" : `${filteredWords.length.toLocaleString()} results`}
              </span>
            </div>

            <div className="catalogue-search-wrap">
              <Search size={19} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search a Sheng word, meaning or translation..."
                aria-label="Search Sheng words and meanings"
              />
              {query && (
                <button type="button" className="catalogue-clear-search" onClick={() => setQuery("")} aria-label="Clear search">
                  <X size={16} />
                </button>
              )}
              <span className="catalogue-search-shortcut">SEARCH</span>
            </div>

            <div className="catalogue-filter-heading">
              <span><SlidersHorizontal size={14} /> EXPLORE BY CATEGORY</span>
              <label className="catalogue-category-select">
                <span className="sr-only">Choose a category</span>
                <select value={activeCategory} onChange={(event) => setActiveCategory(event.target.value)}>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.label}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="catalogue-category-pills" role="group" aria-label="Popular categories">
              {featuredCategories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={activeCategory === category.id ? "is-active" : ""}
                  aria-pressed={activeCategory === category.id}
                  onClick={() => setActiveCategory(category.id)}
                >
                  {category.label}
                </button>
              ))}
            </div>

            <div className="catalogue-list-heading">
              <h3>{activeCategoryLabel}</h3>
              <span>{query ? `Matching “${query}”` : "Browse the collection"}</span>
            </div>

            <div className="catalogue-results" aria-live="polite" aria-busy={loading}>
              {loading ? (
                <div className="catalogue-state"><span className="catalogue-loader" /><p>Gathering the words…</p></div>
              ) : loadError ? (
                <div className="catalogue-state">
                  <h3>Couldn't load the dictionary.</h3>
                  <p>Check your connection and try again.</p>
                  <button type="button" onClick={() => window.location.reload()}>Try again</button>
                </div>
              ) : filteredWords.length === 0 ? (
                <div className="catalogue-state">
                  <h3>No words found.</h3>
                  <p>Try another search or explore a different category.</p>
                  <button type="button" onClick={() => { setQuery(""); setActiveCategory("all"); }}>Show all words</button>
                </div>
              ) : (
                <div className="catalogue-grid">
                  {filteredWords.map((item) => {
                    const meaning = item.englishMeaning?.trim() || item.english?.trim() || "Meaning coming soon.";
                    return (
                      <Link
                        key={item.$id}
                        className="catalogue-word-card"
                        to={`/word/${encodeURIComponent(item.word)}`}
                        aria-label={`Explore ${item.word}: ${meaning}`}
                      >
                        <div className="catalogue-card-topline">
                          <span>{item.category?.trim() || "SHENG WORD"}</span>
                          <ArrowUpRight size={17} />
                        </div>
                        <h3>{item.word}</h3>
                        <p className="catalogue-card-translation">{item.english?.trim() || "Translation coming soon"}</p>
                        <p className="catalogue-card-meaning">{meaning}</p>
                        <div className="catalogue-card-footer">
                          <span>EXPLORE MEANING</span>
                          <span>↗</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          <section className="catalogue-bottom-note">
            <span className="catalogue-kicker">LANGUAGE IN MOTION</span>
            <h2>Sheng never stands still<span>.</span></h2>
            <p>Words shift, meanings grow, and every neighbourhood adds its own flavour. Explore the dictionary and keep reading the streets.</p>
            <Link to="/">Return to Sheng <ArrowUpRight size={15} /></Link>
          </section>

          <footer className="catalogue-footer">
            <Link to="/">SHENG<span>.</span></Link>
            <span>✦ READING THE STREETS</span>
            <Link to="/">BACK TO HOME ↑</Link>
          </footer>
        </div>
      </main>
    </>
  );
};

export default Catalogue;
