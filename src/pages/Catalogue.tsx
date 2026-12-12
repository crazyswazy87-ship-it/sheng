
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import SEO from "../components/SEO";
import { getWordsByCategory } from "../appwrite/api";

interface ShengWord {
  $id: string;
  word: string;
  english: string;
  swahili: string;
  englishMeaning: string;
  swahiliMeaning: string;
  category: string;
  aliases: string[];
}

const SITE_URL = "https://sheng.b7.co.ke";

const categories = [
  { id: "all", label: "All Sheng Words" },
  { id: "nature", label: "Nature" },
  { id: "actions", label: "Actions" },
  { id: "emotions", label: "Emotions" },
  { id: "numbers", label: "Numbers" },
  { id: "places", label: "Places" },
  { id: "people", label: "People" },
  { id: "foods", label: "Foods" },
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
  { id: "relationships", label: "Relationships" },
  { id: "music", label: "Music" },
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
  { id: "greetings", label: "Greetings" },
  { id: "compliments", label: "Compliments" },
];

const Catalogue = () => {
  const [activeCategory, setActiveCategory] = useState("all");
  const [words, setWords] = useState<ShengWord[]>([]);
  const [loading, setLoading] = useState(true);

  /*
   * ==========================================
   * LOAD DICTIONARY WORDS
   * ==========================================
   */

  useEffect(() => {
    let active = true;

    const loadWords = async () => {
      setLoading(true);

      try {
        const result = await getWordsByCategory(activeCategory);

        if (active) {
          setWords(result as unknown as ShengWord[]);
        }
      } catch (error) {
        console.error("Failed to load Sheng words:", error);

        if (active) {
          setWords([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadWords();

    return () => {
      active = false;
    };
  }, [activeCategory]);

  /*
   * ==========================================
   * SEO METADATA
   * ==========================================
   */

  const activeCategoryLabel =
    categories.find((item) => item.id === activeCategory)?.label ??
    "All Sheng Words";

  const pageTitle =
    activeCategory === "all"
      ? "Sheng Dictionary – Kenyan Sheng Words & Meanings | Sheng"
      : `${activeCategoryLabel} in Sheng – Kenyan Sheng Dictionary | Sheng`;

  const pageDescription =
    activeCategory === "all"
      ? "Explore the Kenyan Sheng dictionary. Discover Sheng words, English and Swahili translations, slang meanings and vocabulary from Kenya."
      : `Explore ${activeCategoryLabel.toLowerCase()} in Kenyan Sheng. Discover Sheng words, meanings, English and Swahili translations in our growing dictionary.`;

  /*
   * ==========================================
   * STRUCTURED DATA
   * ==========================================
   *
   * Only the current rendered collection is
   * included in ItemList.
   */

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${SITE_URL}/catalogue#collection`,
      name: pageTitle,
      description: pageDescription,
      url: `${SITE_URL}/catalogue`,
      inLanguage: "en-KE",
      isPartOf: {
        "@type": "WebSite",
        name: "Sheng",
        url: SITE_URL,
      },
      mainEntity: {
        "@id": `${SITE_URL}/catalogue#word-list`,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "@id": `${SITE_URL}/catalogue#word-list`,
      name: "Kenyan Sheng Dictionary Words",
      numberOfItems: words.length,
      itemListElement: words.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.word,
        url: `${SITE_URL}/word/${encodeURIComponent(item.word)}`,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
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
        title={pageTitle}
        description={pageDescription}
        path="/catalogue"
        keywords={[
          "Kenyan Sheng dictionary",
          "Sheng words and meanings",
          "Kenyan slang dictionary",
          "Sheng to English translation",
          "Sheng to Swahili translation",
          "Kenyan street language",
          "popular Sheng words",
          "learn Sheng",
          activeCategoryLabel,
        ]}
        structuredData={structuredData}
      />

      <main className="catalogue-page">

        {/* HEADER */}

        <header className="catalogue-header">

          <p>SHENG.B7.CO.KE DICTIONARY</p>

          <h1>The Sheng Dictionary</h1>

          <p>
            Explore Kenya's evolving Sheng language.
            Discover words, meanings, translations and
            slang used across different communities.
          </p>

        </header>

        {/* CATEGORIES */}

        <nav
          className="catalogue-categories"
          aria-label="Sheng dictionary categories"
        >

          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              className={
                activeCategory === category.id
                  ? "active"
                  : ""
              }
              aria-pressed={activeCategory === category.id}
              onClick={() => setActiveCategory(category.id)}
            >
              {category.label}
            </button>
          ))}

        </nav>

        {/* RESULTS */}

        <section
          className="catalogue-results"
          aria-label="Sheng words"
          aria-busy={loading}
        >

          {loading ? (
            <p>Loading Sheng words...</p>
          ) : words.length === 0 ? (
            <div>
              <h2>No Sheng words found</h2>

              <p>
                This category doesn't have any words yet.
              </p>
            </div>
          ) : (
            <div className="catalogue-grid">

              {words.map((item) => (

                <article
                  key={item.$id}
                  className="catalogue-word-card"
                >

                  <Link
                    to={`/word/${encodeURIComponent(item.word)}`}
                    aria-label={`Learn the meaning of ${item.word} in Sheng`}
                  >

                    <h2>{item.word}</h2>

                    <p>{item.english}</p>

                    <p>{item.englishMeaning}</p>

                  </Link>

                </article>

              ))}

            </div>
          )}

        </section>

        {/* INTRODUCTION */}

        <section className="catalogue-introduction">

          <h2>What is Sheng?</h2>

          <p>
            Sheng is a constantly evolving language variety
            associated with Kenya, particularly urban youth
            culture. It draws vocabulary and influence from
            Swahili, English and many languages spoken across
            Kenya.
          </p>

          <p>
            New words appear, old words change meaning, and
            different communities can use the same word in
            different ways. Sheng.b7.co.ke documents this evolving
            vocabulary and helps people understand the language
            through definitions, translations and examples.
          </p>

        </section>

      </main>
    </>
  );
};

export default Catalogue;
