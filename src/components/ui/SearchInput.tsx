
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Flame, Sparkles } from "lucide-react";
import "../../styles/searchinput.css";
import Strands from "../Strands";
import type { ShengWordDocument } from "../../appwrite/api";

export interface ShengCategory {
  id: string;
  icon: string;
  label: string;
}

interface SearchInputProps {
  query: string;
  setQuery: (value: string) => void;
  placeholder: string;
  onSearch: (word: string) => void | Promise<void>;
  categories: ShengCategory[];
  activeCategory: string;
  onCategorySelect: (category: string) => void;
  discoveryWords: ShengWordDocument[];
  loadingDiscovery?: boolean;
}

const clean = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

const scoreOf = (word: ShengWordDocument) => {
  const raw =
    word.trendingScore ??
    word.trending_score ??
    word.trendScore ??
    word.score ??
    0;

  const score = Number(raw);
  return Number.isFinite(score) ? score : 0;
};

const meaningOf = (word: ShengWordDocument) =>
  clean(word.englishMeaning) ||
  clean(word.swahiliMeaning) ||
  clean(word.english) ||
  clean(word.swahili) ||
  clean(word.meaning);

const examplesOf = (word: ShengWordDocument) => {
  if (typeof word.example === "string" && word.example.trim()) {
    return word.example.trim();
  }

  if (typeof word.usage === "string" && word.usage.trim()) {
    return word.usage.trim();
  }

  if (Array.isArray(word.examples)) {
    return word.examples
      .filter((item) => typeof item === "string")
      .join(" ");
  }

  return typeof word.examples === "string"
    ? word.examples.trim()
    : "";
};

const getQuestion = (word: ShengWordDocument, index: number) => {
  const term = clean(word.word) || "this word";
  const meaning = meaningOf(word).toLowerCase();
  const category = clean(word.category).toLowerCase();
  const hasExample = Boolean(examplesOf(word));

  if (
    /(person|people|friend|group|man|woman|someone|crowd|gang)/.test(meaning) ||
    /(people|person|relationships)/.test(category)
  ) {
    return [
      `Who would you call ${term}?`,
      `When would someone use "${term}"?`,
      `What does ${term} tell you about a person?`,
    ][index % 3];
  }

  if (
    /(feel|feeling|happy|sad|angry|love|fear|emotion|mood)/.test(meaning) ||
    /(emotion|feelings)/.test(category)
  ) {
    return [
      `What feeling does ${term} express?`,
      `When would you say ${term}?`,
      `How is ${term} used in everyday conversation?`,
    ][index % 3];
  }

  if (
    /(do|make|move|run|walk|steal|leave|go|action|act)/.test(meaning) ||
    /(action|movement)/.test(category)
  ) {
    return [
      `What does it mean to ${term}?`,
      `When would someone ${term}?`,
      `How is ${term} used in a sentence?`,
    ][index % 3];
  }

  if (
    /(place|area|location|town|home|house|street)/.test(meaning) ||
    /(places|housing)/.test(category)
  ) {
    return [
      `What place does ${term} refer to?`,
      `Where would you hear someone say ${term}?`,
      `How is ${term} used when talking about a place?`,
    ][index % 3];
  }

  if (hasExample) {
    return [
      `How would you use ${term} in a conversation?`,
      `What does ${term} mean in everyday Sheng?`,
      `When does ${term} fit naturally into a sentence?`,
    ][index % 3];
  }

  return [
    `What does ${term} mean?`,
    `When would someone say ${term}?`,
    `How is ${term} used in everyday Sheng?`,
  ][index % 3];
};

export default function SearchInput({
  query,
  setQuery,
  placeholder,
  onSearch,
  categories = [],
  activeCategory = "all",
  onCategorySelect,
  discoveryWords = [],
  loadingDiscovery = false,
}: SearchInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const resumeTimerRef = useRef<number | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [carouselPaused, setCarouselPaused] = useState(false);

  // ---------------------------------------------
  // WORDS FILTERING
  // ---------------------------------------------

  const activeWords = useMemo(() => {
    const filtered =
      activeCategory === "all"
        ? discoveryWords
        : discoveryWords.filter(
            (item) =>
              clean(item.category).toLowerCase() ===
              activeCategory.toLowerCase()
          );

    return [...filtered].sort(
      (a, b) => scoreOf(b) - scoreOf(a)
    );
  }, [discoveryWords, activeCategory]);

  // ---------------------------------------------
  // DISCOVERY SUGGESTIONS
  // ---------------------------------------------

  const suggestions = useMemo(() => {
    if (!activeWords.length) return [];

    const top = activeWords.slice(0, 8);

    const discovery =
      activeWords.length > 8
        ? activeWords
            .slice(8)
            .filter((_, index) => index % 3 === 0)
            .slice(0, 4)
        : [];

    const mixed = [
      ...top.slice(0, 3),
      ...discovery.slice(0, 2),
      ...top.slice(3),
    ];

    const seen = new Set<string>();

    return mixed
      .filter((item) => {
        const key = clean(item.word).toLowerCase();

        if (!key || seen.has(key)) return false;

        seen.add(key);
        return true;
      })
      .slice(0, 4)
      .map((item, index) => ({
        word: clean(item.word),
        category: clean(item.category) || "Sheng",
        question: getQuestion(item, index),
        score: scoreOf(item),
      }));
  }, [activeWords]);

  // ---------------------------------------------
  // TRENDING SEARCHES
  // ---------------------------------------------

  const trending = useMemo(
    () =>
      [...discoveryWords]
        .filter((item) => clean(item.word))
        .sort((a, b) => scoreOf(b) - scoreOf(a))
        .slice(0, 5),
    [discoveryWords]
  );

  // ---------------------------------------------
  // AUTOMATIC DISCOVERY PANEL
  // ---------------------------------------------

useEffect(() => {
  const timer = window.setTimeout(() => {
    setIsOpen(true);
  }, 11000);

  return () => window.clearTimeout(timer);
}, []);

  // ---------------------------------------------
  // CLOSE WHEN CLICKING OUTSIDE
  // ---------------------------------------------

  useEffect(() => {
    const outside = (event: globalThis.MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };

    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);

    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  // ---------------------------------------------
  // RESET CAROUSEL WHEN PANEL OPENS
  // ---------------------------------------------

  useEffect(() => {
    if (!isOpen) return;

    carouselRef.current?.scrollTo({
      left: 0,
      behavior: "auto",
    });

    setCarouselPaused(false);
  }, [isOpen]);

  // ---------------------------------------------
  // CAROUSEL INTERACTION CONTROLS
  // ---------------------------------------------

  const clearResumeTimer = () => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  };

  const pauseCarousel = () => {
    clearResumeTimer();
    setCarouselPaused(true);
  };

  const resumeCarousel = (delay = 1800) => {
    clearResumeTimer();

    resumeTimerRef.current = window.setTimeout(() => {
      setCarouselPaused(false);
      resumeTimerRef.current = null;
    }, delay);
  };

  const handlePointerDown = () => {
    pauseCarousel();
  };

  const handlePointerUp = () => {
    resumeCarousel();
  };

  const handleWheel = () => {
    pauseCarousel();
    resumeCarousel(2200);
  };

  // ---------------------------------------------
  // AUTOPLAY CAROUSEL
  // ---------------------------------------------

  useEffect(() => {
    if (
      !isOpen ||
      carouselPaused ||
      categories.length < 2
    ) {
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) return;

    const timer = window.setInterval(() => {
      const node = carouselRef.current;

      if (!node || node.clientWidth === 0) return;

      // Don't move while the browser tab is hidden.
      if (document.hidden) return;

      const maxScroll =
        node.scrollWidth - node.clientWidth;

      // Nothing to scroll.
      if (maxScroll <= 2) return;

      const containerRect = node.getBoundingClientRect();

      const cards = Array.from(
        node.querySelectorAll<HTMLElement>(".category-card")
      );

      // Find the next card that hasn't entered the visible area.
      const nextCard = cards.find((card) => {
        const rect = card.getBoundingClientRect();

        return rect.left > containerRect.left + 10;
      });

      let nextPosition: number;

      if (!nextCard) {
        nextPosition = 0;
      } else {
        const cardRect = nextCard.getBoundingClientRect();

        nextPosition =
          node.scrollLeft +
          (cardRect.left - containerRect.left);
      }

      // Return to the beginning after reaching the end.
      if (node.scrollLeft >= maxScroll - 8) {
        nextPosition = 0;
      }

      node.scrollTo({
        left: Math.min(nextPosition, maxScroll),
        behavior: "smooth",
      });
    }, 3500);

    return () => window.clearInterval(timer);
  }, [isOpen, carouselPaused, categories.length]);

  // ---------------------------------------------
  // CLEANUP
  // ---------------------------------------------

  useEffect(() => {
    return () => {
      clearResumeTimer();
    };
  }, []);

  // ---------------------------------------------
  // SEARCH
  // ---------------------------------------------

  const submit = (word: string) => {
    const value = word.trim();

    if (!value) return;

    setIsOpen(false);
    inputRef.current?.blur();

    void onSearch(value);
  };

  const selectSuggestion = (word: string) => {
    setQuery(word);
    submit(word);
  };

  // ---------------------------------------------
  // RENDER
  // ---------------------------------------------

  return (
    <div
      className="b2x-inner search-input-component"
      ref={wrapperRef}
    >

   
    <div className="b2x-search-container">

      <div className={`b2x-input-shell ${query.trim() ? "is-typing" : ""}`}>

        <input
          ref={inputRef}
          className="b2x-input"
          value={query}
          placeholder={`Search "${placeholder}"`}
          autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit(query);
            }
          }}
        />

        <button
          type="button"
          className={`b2x-discovery-toggle ${
            isOpen ? "b2x-discovery-toggle-open" : ""
          }`}
          onClick={() => setIsOpen((value) => !value)}
          aria-label={isOpen ? "Close suggestions" : "Open suggestions"}
          aria-expanded={isOpen}
          aria-controls="sheng-discovery-panel"
        >
          <Sparkles size={18} />
        </button>

      </div>

      {/* Strands stays outside the grey input */}

      <button
        type="button"
        className={`b2x-search-btn ${
          query.trim() ? "b2x-search-btn-active" : ""
        }`}
        onClick={() => submit(query)}
        disabled={!query.trim()}
        aria-label="Search"
      >
        <Strands
          colors={["#7cff67", "#ff2727", "#5798f4"]}
          count={3}
          speed={0.5}
          amplitude={1.6}
          waviness={1}
          thickness={1.4}
          glow={2.6}
          taper={4}
          spread={1}
          intensity={0.6}
          saturation={3}
          opacity={1}
          scale={1.4}
          glass
          refraction={1}
          dispersion={1}
          glassSize={0.95}
          hueShift={0}
        />
      </button>

    </div>


      {isOpen && (
        <section
          className="b2x-discovery-panel"
          id="sheng-discovery-panel"
        >
          <div className="b2x-discovery-heading">
            <div
              ref={carouselRef}
              className="category-carousel"
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onLostPointerCapture={handlePointerUp}
              onMouseEnter={pauseCarousel}
              onMouseLeave={() => {
                resumeCarousel(500);
              }}
              onWheel={handleWheel}
              onTouchStart={handlePointerDown}
              onTouchEnd={handlePointerUp}
              onTouchCancel={handlePointerUp}
              aria-label="Explore Sheng categories"
            >
              {categories.map((category) => (
                <button
                  type="button"
                  key={category.id}
                  className={`category-card ${
                    activeCategory === category.id
                      ? "active"
                      : ""
                  }`}
                  aria-pressed={
                    activeCategory === category.id
                  }
                  onClick={() => {
                    onCategorySelect(category.id);
                    resumeCarousel(1800);
                  }}
                >
                  <span className="emoji">
                    {category.icon}
                  </span>

                  <span>{category.label}</span>
                </button>
              ))}
            </div>

            <span className="b2x-discovery-caption">
              <Sparkles size={12} />
              Explore by meaning and category
            </span>
          </div>

          <div className="b2x-prompt-list">
            <div className="b2x-trending-heading">
              <span>
                <Sparkles size={14} />

                {activeCategory === "all"
                  ? "Picked from the streets"
                  : `Explore ${
                      categories.find(
                        (item) =>
                          item.id === activeCategory
                      )?.label ?? activeCategory
                    }`}
              </span>

              <small>
                {loadingDiscovery
                  ? "Loading…"
                  : `${activeWords.length} words`}
              </small>
            </div>

            {loadingDiscovery ? (
              <p className="b2x-discovery-empty">
                Finding words from the Sheng dictionary…
              </p>
            ) : suggestions.length ? (
              suggestions.map((item) => (
                <button
                  type="button"
                  className="b2x-prompt-item"
                  key={item.word}
                  onMouseDown={(event) =>
                    event.preventDefault()
                  }
                  onClick={() =>
                    selectSuggestion(item.word)
                  }
                >
                  <span className="b2x-prompt-copy">
                    <span className="b2x-prompt-text">
                      {item.question}
                    </span>

                    <span className="b2x-prompt-category">
                      {item.category} · {item.word}
                    </span>
                  </span>

                  <ChevronDown size={15} />
                </button>
              ))
            ) : (
              <p className="b2x-discovery-empty">
                No words found in this category yet.
              </p>
            )}
          </div>

          {trending.length > 0 && (
            <div className="b2x-trending-section">
              <div className="b2x-trending-heading">
                <span>
                  <Flame size={14} />
                  Trending searches
                </span>

                <small>By popularity</small>
              </div>

              <div className="b2x-trending-words">
                {trending.map((item) => (
                  <button
                    type="button"
                    className="b2x-trending-chip"
                    key={item.$id}
                    onMouseDown={(event) =>
                      event.preventDefault()
                    }
                    onClick={() =>
                      selectSuggestion(clean(item.word))
                    }
                  >
                    {clean(item.word)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="b2x-discovery-footer">
            <span>Reading the streets.</span>
            <span>✦ SHENG AI</span>
          </div>
        </section>
      )}
    </div>
  );
}
