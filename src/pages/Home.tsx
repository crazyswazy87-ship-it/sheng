
import {
  useCallback,
  useEffect,
  useMemo,

  useState,
  type JSX,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from "react";

import {
  BookPlus,
  ScrollText,
  MessageSquarePlus,
  Crown,
  History,
  Info,
} from "lucide-react";

import {
  FaInstagram,
  FaTwitter,
  FaWhatsapp,
} from "react-icons/fa";

import bseven from "../../public/assets/images/bseven-white.png";
import Logotu from "../../public/assets/images/sheng-trs.png";
import Logo from "../../public/assets/images/sheng-trs.png";

import Aurora from "../components/Aurora";
import Chat from "../components/shared/Chat";
import ShinyText from "../components/ShinyText";
import Shuffle from "../components/Shuffle";
import StaggeredMenu from "../components/StaggeredMenu";
import SEO from "../components/SEO";
import SearchInput from "../components/ui/SearchInput";

import { useSearch } from "../hooks/useSearch";

import {
  getWordsByCategory,
  subscribeToShengDrops,
  createShengSuggestion,
  type ShengWordDocument,
} from "../appwrite/api";

/* =========================================================
   CONSTANTS
   ========================================================= */

const MAX_REVEAL = 230;

const HISTORY_STORAGE_KEY = "shengai_history";

const clamp = (
  value: number,
  min: number,
  max: number
): number => Math.max(min, Math.min(max, value));

/* =========================================================
   TYPES
   ========================================================= */

type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  content: string | ShengWordDocument | null;
  loading?: boolean;
  searchedWord?: string;
};

type ChatHistory = {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
};

export type ShengCategory = {
  id: string;
  icon: string;
  label: string;
};

interface TileProps {
  icon: ReactNode;
  label: string;
  active?: boolean;
}

function Tile({
  icon,
  label,
  active,
}: TileProps): JSX.Element {
  return (
    <div
      className={`quick-settings-tile ${
        active ? "quick-settings-tile-active" : ""
      }`}
    >
      {icon}

      <span className="quick-settings-tile-label">
        {label}
      </span>
    </div>
  );
}

/* =========================================================
   SHENG CATEGORIES
   ========================================================= */

const categories: ShengCategory[] = [
  { id: "all", icon: "🌐", label: "All" },
  { id: "nature", icon: "🌿", label: "Nature" },
  { id: "actions", icon: "🏃", label: "Actions" },
  { id: "emotions", icon: "😊", label: "Emotions" },
  { id: "numbers", icon: "🔢", label: "Numbers" },
  { id: "places", icon: "📍", label: "Places" },
  { id: "people", icon: "👥", label: "People" },
  { id: "foods", icon: "🍔", label: "Foods" },
  { id: "general", icon: "📖", label: "General" },
  { id: "languages", icon: "🗣️", label: "Languages" },
  { id: "objects", icon: "📦", label: "Objects" },
  { id: "movements", icon: "🚶", label: "Movements" },
  { id: "education", icon: "🎓", label: "Education" },
  { id: "transport", icon: "🚌", label: "Transport" },
  { id: "drugs", icon: "💊", label: "Drugs" },
  { id: "communication", icon: "💬", label: "Communication" },
  { id: "clothing", icon: "👕", label: "Clothing" },
  { id: "health", icon: "🩺", label: "Health" },
  { id: "currencies", icon: "💰", label: "Currencies" },
  { id: "body", icon: "🦴", label: "Body" },
  { id: "beauty", icon: "💄", label: "Beauty" },
  { id: "relationships", icon: "❤️", label: "Relationships" },
  { id: "music", icon: "🎵", label: "Music" },
  { id: "decriptive", icon: "🏷️", label: "Descriptive" },
  { id: "housing", icon: "🏠", label: "Housing" },
  { id: "entertainment", icon: "🎭", label: "Entertainment" },
  { id: "sounds", icon: "🔊", label: "Sounds" },
  { id: "order", icon: "📋", label: "Order" },
  { id: "time", icon: "⏰", label: "Time" },
  { id: "media", icon: "📺", label: "Media" },
  { id: "appearance", icon: "🪞", label: "Appearance" },
  { id: "work", icon: "💼", label: "Work" },
  { id: "animals", icon: "🐾", label: "Animals" },
  { id: "materials", icon: "🧱", label: "Materials" },
  { id: "utitlities", icon: "🛠️", label: "Utilities" },
  { id: "household", icon: "🛋️", label: "Household" },
  { id: "enviroment", icon: "🌍", label: "Environment" },
  { id: "accessories", icon: "👜", label: "Accessories" },
  { id: "electronics", icon: "💻", label: "Electronics" },
  { id: "sports", icon: "⚽", label: "Sports" },
  { id: "life", icon: "🌱", label: "Life" },
  { id: "insults", icon: "😤", label: "Insults" },
  { id: "greetings", icon: "👋", label: "Greetings" },
  { id: "compliments", icon: "🌟", label: "Compliments" },
];

/* =========================================================
   HOME COMPONENT
   ========================================================= */

const Home = () => {
  const { search } = useSearch();

  /* =====================================================
     QUICK SETTINGS
     ===================================================== */

  const [reveal, setReveal] = useState(0);

  const toggleQuickSettings = useCallback(() => {
    setReveal((current) =>
      current > 0 ? 0 : MAX_REVEAL
    );
  }, []);

  const progress = reveal / MAX_REVEAL;
  const scale = 1 - progress * 0.06;
  const radius = 8 + progress * 26;

  /* =====================================================
     CHAT STATE
     ===================================================== */

  const [query, setQuery] = useState("");

  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [history, setHistory] = useState<ChatHistory[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!saved) return [];

      const parsed: unknown = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];

      return parsed.filter((item): item is ChatHistory => {
        if (typeof item !== "object" || item === null) return false;

        const candidate = item as Record<string, unknown>;

        return (
          typeof candidate.id === "string" &&
          typeof candidate.title === "string" &&
          Array.isArray(candidate.messages) &&
          typeof candidate.createdAt === "number" &&
          typeof candidate.updatedAt === "number"
        );
      });
    } catch (error) {
      console.error("Failed to load ShengAI history:", error);
      localStorage.removeItem(HISTORY_STORAGE_KEY);
      return [];
    }
  });

  const [conversationId, setConversationId] =
    useState<string | null>(null);

  const [searching, setSearching] = useState(false);

  /* =====================================================
     DISCOVERY / APPWRITE STATE
     ===================================================== */

  const [discoveryWords, setDiscoveryWords] =
    useState<ShengWordDocument[]>([]);

  const [loadingDiscovery, setLoadingDiscovery] =
    useState(true);

  const [activeCategory, setActiveCategory] =
    useState("all");

  const [placeholder, setPlaceholder] = useState("");

  const normalize = (value: unknown): string =>
    typeof value === "string"
      ? value.trim().toLowerCase()
      : "";

  /* =====================================================
     CATEGORY FILTERING
     ===================================================== */

  const categoryWords = useMemo(() => {
    if (activeCategory === "all") {
      return discoveryWords;
    }

    return discoveryWords.filter(
      (word) =>
        normalize(word.category) === activeCategory
    );
  }, [discoveryWords, activeCategory]);

  const activeWords = useMemo(() => {
    return categoryWords
      .map((word) => word.word)
      .filter(
        (word): word is string =>
          typeof word === "string" &&
          word.trim().length > 0
      );
  }, [categoryWords]);

  /* =====================================================
     LOAD APPWRITE WORDS
     ===================================================== */

  const loadDiscoveryWords = useCallback(async () => {
    try {
      setLoadingDiscovery(true);

      const documents = await getWordsByCategory("all");

      const validDocuments = Array.isArray(documents)
        ? (documents.filter(
            (document) =>
              document &&
              typeof document.word === "string" &&
              document.word.trim().length > 0
          ) as ShengWordDocument[])
        : [];

      setDiscoveryWords(validDocuments);
    } catch (error) {
      console.error(
        "Failed to load Sheng discovery words:",
        error
      );

      setDiscoveryWords([]);
    } finally {
      setLoadingDiscovery(false);
    }
  }, []);

  useEffect(() => {
    void loadDiscoveryWords();
  }, [loadDiscoveryWords]);

  /* =====================================================
     DYNAMIC SEARCH PLACEHOLDER
     ===================================================== */

  useEffect(() => {
    if (!activeWords.length) {
      setPlaceholder("");
      return;
    }

    const updatePlaceholder = () => {
      const randomIndex = Math.floor(
        Math.random() * activeWords.length
      );

      setPlaceholder(activeWords[randomIndex]);
    };

    updatePlaceholder();

    const interval = window.setInterval(
      updatePlaceholder,
      3000
    );

    return () => window.clearInterval(interval);
  }, [activeWords]);

  /* =====================================================
     HISTORY / MODALS
     ===================================================== */

  const [showHistory, setShowHistory] = useState(false);

  const [showAbout, setShowAbout] = useState(false);

  const [showTermsOfUse, setShowTermsOfUse] =
    useState(false);

  const [showSuggestSheng, setShowSuggestSheng] =
    useState(false);

  const [suggestionWord, setSuggestionWord] =
    useState("");

  const [suggestionMeaning, setSuggestionMeaning] =
    useState("");

  const [suggestionExample, setSuggestionExample] =
    useState("");

  const [submittingSuggestion, setSubmittingSuggestion] =
    useState(false);

  const [suggestionMessage, setSuggestionMessage] =
    useState("");

  /* =====================================================
     SUBSCRIPTION STATE
     ===================================================== */

  const [showSubscribe, setShowSubscribe] =
    useState(false);

  const [email, setEmail] = useState("");

  const [subscribing, setSubscribing] =
    useState(false);

  const [subscribeMessage, setSubscribeMessage] =
    useState("");

  /* =====================================================
     LOADER
     ===================================================== */

  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsLoading(false);
    }, 7000);

    return () => window.clearTimeout(timer);
  }, []);

  /* =====================================================
     SAVE HISTORY
     ===================================================== */

  const saveHistory = useCallback(
    (conversation: ChatHistory) => {
      setHistory((previous) => {
        const updated = [
          conversation,
          ...previous.filter(
            (item) => item.id !== conversation.id
          ),
        ];

        try {
          localStorage.setItem(
            HISTORY_STORAGE_KEY,
            JSON.stringify(updated)
          );
        } catch (error) {
          console.error(
            "Failed to save ShengAI history:",
            error
          );
        }

        return updated;
      });
    },
    []
  );

  /* =====================================================
     NEW CHAT
     ===================================================== */

  const newChat = useCallback(() => {
    if (messages.length > 0) {
      const firstUserMessage = messages.find(
        (message) => message.role === "user"
      );

      const now = Date.now();

      saveHistory({
        id: conversationId || crypto.randomUUID(),
        title:
          typeof firstUserMessage?.content === "string"
            ? firstUserMessage.content.slice(0, 50)
            : "New Conversation",
        messages,
        createdAt: now,
        updatedAt: now,
      });
    }

    setMessages([]);
    setQuery("");
    setConversationId(null);
    setShowHistory(false);
    setReveal(0);
    setSearching(false);
  }, [messages, conversationId, saveHistory]);

  /* =====================================================
     CATEGORY SELECTION
     ===================================================== */

  const loadCategoryWordsAndSelect = useCallback(
    (category: string) => {
      setActiveCategory(category.toLowerCase());
    },
    []
  );

  /* =====================================================
     NORMAL SEARCH
     ===================================================== */

  const handleSearch = useCallback(
    async (input?: string) => {
      const currentQuery = (input ?? query).trim();

      if (!currentQuery || searching) return;

      if (typeof document !== "undefined") {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      }

      const userId = Date.now();
      const aiId = userId + 1;

      const userMessage: ChatMessage = {
        id: userId,
        role: "user",
        content: currentQuery,
      };

      const loadingMessage: ChatMessage = {
        id: aiId,
        role: "assistant",
        content: null,
        loading: true,
        searchedWord: currentQuery,
      };

      const activeConversationId =
        conversationId || crypto.randomUUID();

      setSearching(true);
      setQuery("");
      setConversationId(activeConversationId);

      setMessages((previous) => [
        ...previous,
        userMessage,
        loadingMessage,
      ]);

      try {
        const response = await search(currentQuery);

        setMessages((previous) => {
          const finalMessages = previous.map((message) =>
            message.id === aiId
              ? {
                  ...message,
                  content: response,
                  loading: false,
                }
              : message
          );

          const now = Date.now();

          const conversation: ChatHistory = {
            id: activeConversationId,
            title: currentQuery.slice(0, 50),
            messages: finalMessages,
            createdAt: now,
            updatedAt: now,
          };

          saveHistory(conversation);

          return finalMessages;
        });
      } catch (error) {
        console.error("ShengAI search failed:", error);

        setMessages((previous) => {
          const finalMessages = previous.map((message) =>
            message.id === aiId
              ? {
                  ...message,
                  content: null,
                  loading: false,
                }
              : message
          );

          const now = Date.now();

          saveHistory({
            id: activeConversationId,
            title: currentQuery.slice(0, 50),
            messages: finalMessages,
            createdAt: now,
            updatedAt: now,
          });

          return finalMessages;
        });
      } finally {
        setSearching(false);
      }
    },
    [query, searching, conversationId, search, saveHistory]
  );

  /* =====================================================
     DEEP SEARCH
     ===================================================== */

  const handleDeepSearch = useCallback(
    async (word: string) => {
      const cleanWord = word.trim();

      if (!cleanWord) return;

      try {
        const response = await search(cleanWord, true);

        if (response) {
          setMessages((previous) => [
            ...previous,
            {
              id: Date.now(),
              role: "assistant",
              content: response,
              loading: false,
              searchedWord: cleanWord,
            },
          ]);

          return;
        }

        setSuggestionWord(cleanWord);
        setSuggestionMeaning("");
        setSuggestionExample("");
        setSuggestionMessage("");
        setShowSuggestSheng(true);
      } catch (error) {
        console.error("Deep search failed:", error);

        setSuggestionWord(cleanWord);
        setSuggestionMeaning("");
        setSuggestionExample("");
        setSuggestionMessage("");
        setShowSuggestSheng(true);
      }
    },
    [search]
  );

  /* =====================================================
     HISTORY ACTIONS
     ===================================================== */

  const openHistory = useCallback(() => {
    setReveal(0);
    setShowHistory(true);
  }, []);

  const loadHistory = useCallback(
    (conversation: ChatHistory) => {
      setMessages(conversation.messages);
      setConversationId(conversation.id);
      setQuery("");
      setShowHistory(false);
      setReveal(0);
      setSearching(false);
    },
    []
  );

  const deleteHistory = useCallback(
    (event: MouseEvent<HTMLButtonElement>, id: string) => {
      event.stopPropagation();

      setHistory((previous) => {
        const updated = previous.filter(
          (conversation) => conversation.id !== id
        );

        try {
          localStorage.setItem(
            HISTORY_STORAGE_KEY,
            JSON.stringify(updated)
          );
        } catch (error) {
          console.error("Failed to update history:", error);
        }

        return updated;
      });

      if (conversationId === id) {
        setMessages([]);
        setConversationId(null);
      }
    },
    [conversationId]
  );

  /* =====================================================
     SUBSCRIPTION
     ===================================================== */

  const handleSubscribe = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || subscribing) return;

    try {
      setSubscribing(true);
      setSubscribeMessage("");

      await subscribeToShengDrops(cleanEmail);

      setSubscribeMessage(
        "Rada safi! We'll let you know when something new drops."
      );

      setEmail("");
    } catch (error: unknown) {
      console.error("Subscription failed:", error);

      const isDuplicate =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 409;

      setSubscribeMessage(
        isDuplicate
          ? "Nakungam! You're already on the list 👀"
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubscribing(false);
    }
  };

  /* =====================================================
     SHENTEZO / USER SUGGESTIONS
     ===================================================== */

  const handleSuggestionSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const word = suggestionWord.trim();
    const meaning = suggestionMeaning.trim();
    const example = suggestionExample.trim();

    if (!word || !meaning || submittingSuggestion) {
      setSuggestionMessage(
        !word
          ? "Enter the Sheng word first."
          : "Tell us what the word means."
      );

      return;
    }

    try {
      setSubmittingSuggestion(true);
      setSuggestionMessage("");

      await createShengSuggestion({
        word,
        meaning,
        example,
      });

      setSuggestionWord("");
      setSuggestionMeaning("");
      setSuggestionExample("");

      setSuggestionMessage(
        "Rada safi! The streets just got a little smarter!"
      );
    } catch (error) {
      console.error("Sheng suggestion failed:", error);

      setSuggestionMessage(
        "Something went wrong. Please try again."
      );
    } finally {
      setSubmittingSuggestion(false);
    }
  };

  /* =====================================================
     MODAL OPENERS
     ===================================================== */

  const openSuggestSheng = () => {
    setReveal(0);
    setSuggestionMessage("");
    setShowSuggestSheng(true);
  };

  const openAbout = () => {
    setReveal(0);
    setShowAbout(true);
  };

  const openTerms = () => {
    setReveal(0);
    setShowTermsOfUse(true);
  };

  const openSubscribe = () => {
    setReveal(0);
    setSubscribeMessage("");
    setShowSubscribe(true);
  };

  /* =====================================================
     RENDER
     ===================================================== */

  return (
    <>
      <SEO
        title="Sheng.b7.co.ke — Kenya's AI-Powered Sheng Dictionary"
        description="Discover Sheng words, meanings, translations and expressions with ShengAI."
        path="/"
      />

      {/* =====================================================
          LOADER
          ===================================================== */}

      {isLoading && (
        <div className="sheng-loader">
          <div className="sheng-loader-content">
            <img
              src={Logotu}
              alt="ShengAI"
              className="sheng-loader-logo"
            />

            <div className="sheng-loader-text">
              <span className="comp-name">
                <span className="d1fnn">S</span>
                <span className="d2fnn">H</span>
                <span className="d3fnn">ENG</span>
              </span>

              <div className="top-defn">
                <span className="d1fn">Swahili</span>
                <hr className="hr" />
                <span className="d2fn">Hoodslang</span>
                <hr className="hr" />
                <span className="d3fn">ENGlish</span>
              </div>
            </div>

            <div className="sheng-loader-bar">
              <div className="sheng-loader-progress" />
            </div>
          </div>
        </div>
      )}

      <div className="quick-settings-page">

        {/* =================================================
            HISTORY MODAL
            ================================================= */}

        {showHistory && (
          <div
            className="history-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowHistory(false);
              }
            }}
          >
            <div className="history-panel">
              <div className="history-header">
                <div>
                  <h2>History</h2>
                  <span>
                    {history.length} conversation
                    {history.length !== 1 ? "s" : ""}
                  </span>
                </div>

                <button
                  type="button"
                  className="history-close"
                  onClick={() => setShowHistory(false)}
                  aria-label="Close history"
                >
                  ×
                </button>
              </div>

              {history.length === 0 ? (
                <div className="history-empty">
                  <History size={38} />

                  <h3>No conversations yet</h3>

                  <p>
                    Your ShengAI searches will appear here.
                  </p>
                </div>
              ) : (
                <div className="history-list">
                  {history.map((conversation) => (
                    <div
                      key={conversation.id}
                      className="history-item"
                      onClick={() => loadHistory(conversation)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" ||
                          event.key === " "
                        ) {
                          event.preventDefault();
                          loadHistory(conversation);
                        }
                      }}
                    >
                      <div className="history-item-icon">
                        <History size={18} />
                      </div>

                      <div className="history-item-content">
                        <strong>
                          {conversation.title}
                        </strong>

                        <span>
                          {conversation.messages.length} messages
                        </span>
                      </div>

                      <button
                        type="button"
                        className="history-delete"
                        onClick={(event) =>
                          deleteHistory(event, conversation.id)
                        }
                        aria-label="Delete conversation"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =================================================
            SUBSCRIBE MODAL
            ================================================= */}

        {showSubscribe && (
          <div
            className="history-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowSubscribe(false);
              }
            }}
          >
            <div className="history-panel">
              <div className="history-header">
                <div>
                  <h2>Subscribe</h2>
                  <span>Stay in the Sheng loop</span>
                </div>

                <button
                  type="button"
                  className="history-close"
                  onClick={() => setShowSubscribe(false)}
                  aria-label="Close subscription"
                >
                  ×
                </button>
              </div>

              <div className="subscribe-content">
                <Crown size={38} />

                <h3>Never miss a Sheng drop.</h3>

                <p>
                  Sunda email yako, tutakushow new sheng words
                  ziki donjo!
                </p>

                <form onSubmit={handleSubscribe}>
                  <div className="sheng-drop-georgia">
                    <input
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(event) =>
                        setEmail(event.target.value)
                      }
                      required
                    />

                    <button
                      type="submit"
                      disabled={subscribing}
                    >
                      {subscribing
                        ? "Joining..."
                        : "Keep me posted"}
                    </button>
                  </div>
                </form>

                {subscribeMessage && (
                  <p
                    className="subscribe-message"
                    role="status"
                  >
                    {subscribeMessage}
                  </p>
                )}

                <small>
                  No spam. Just fresh Sheng drops and important
                  updates.
                </small>
              </div>
            </div>
          </div>
        )}

        {/* =================================================
            ABOUT MODAL
            ================================================= */}

        {showAbout && (
          <div
            className="history-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowAbout(false);
              }
            }}
          >
            <div className="history-panel">
              <div className="history-header">
                <div>
                  <h2>About Sheng</h2>
                  <span>Learn more about Sheng</span>
                </div>

                <button
                  type="button"
                  className="history-close"
                  onClick={() => setShowAbout(false)}
                  aria-label="Close about"
                >
                  ×
                </button>
              </div>

              <div className="about-content">
                <h1>Sheng ni ya hood.</h1>

                <p>
                  Sheng is always moving. New words drop, meanings
                  switch, and every hood has its own lingos.
                </p>

                <p>
                  <strong>Sheng AI</strong> is an AI-powered Sheng
                  translator that helps turn English and Swahili
                  into Sheng, so you can understand the lingo
                  without looking lost in the conversation.
                </p>

                <div className="about-warning">
                  <strong>
                    But don't get too comfortable si unangam AI
                    si wasee wa mtaa 😅
                  </strong>

                  <p>
                    Sheng AI can make mistakes. Context matters,
                    locations matter, and sometimes the streets
                    simply know better.
                  </p>
                </div>

                <div className="about-tagline">
                  <h3>
                    We don't teach the streets Sheng.
                  </h3>

                  <strong>WE HELP YOU CATCH UP.</strong>
                </div>

                <div className="about-footer">
                  <div className="blockseven-logo">
                    <img
                      src={bseven}
                      alt="Block Seven"
                      height={30}
                      className="iiindaaa"
                    />
                  </div>

                  <h2>
                    <a
                      href="https://blockseven.vercel.app"
                      className="belo"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      BLOCK SEVEN
                    </a>
                  </h2>

                  <span>ECOSYSTEMS</span>

                  <p>
                    Built with AI. Inspired by the streets.
                  </p>

                  <div className="copyright">
                    © 2026 BLOCKSEVEN ECOSYSTEMS. All rights reserved.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =================================================
            TERMS OF USE MODAL
            ================================================= */}

        {showTermsOfUse && (
          <div
            className="history-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowTermsOfUse(false);
              }
            }}
          >
            <div className="history-panel terms-panel">
              <div className="history-header">
                <div>
                  <h2>Terms of Use</h2>
                  <span>Sheng</span>
                </div>

                <button
                  type="button"
                  className="history-close"
                  onClick={() => setShowTermsOfUse(false)}
                  aria-label="Close terms"
                >
                  ×
                </button>
              </div>

              <div className="terms-content">
                <span className="terms-updated">
                  Last updated: August 2026
                </span>

                <h3>Welcome to ShengAI</h3>

                <p>
                  ShengAI is a platform created to help people
                  discover, understand, and explore Sheng and its
                  evolving vocabulary.
                </p>

                <p>
                  By using ShengAI, you agree to these Terms of Use.
                </p>

                <h3>1. About ShengAI</h3>

                <p>
                  ShengAI provides information about Sheng words,
                  phrases, meanings, translations and usage.
                  Meanings may differ between communities,
                  locations and generations.
                </p>

                <h3>2. Accuracy of Information</h3>

                <p>
                  We aim to provide accurate information, but
                  cannot guarantee every definition, translation
                  or example is completely accurate or current.
                </p>

                <h3>3. User Contributions</h3>

                <p>
                  Users may suggest new Sheng words, phrases,
                  meanings and examples. Submissions may be
                  reviewed before being added to our database.
                </p>

                <h3>4. Respect for Sheng</h3>

                <p>
                  Sheng belongs to the communities and speakers
                  who create, use and evolve it. ShengAI does not
                  claim ownership of Sheng as a language.
                </p>

                <h3>5. Acceptable Use</h3>

                <p>You agree not to use ShengAI to:</p>

                <ul>
                  <li>Break applicable laws.</li>
                  <li>Harass, threaten or harm others.</li>
                  <li>Submit malicious information.</li>
                  <li>Disrupt the platform.</li>
                  <li>Gain unauthorized database access.</li>
                  <li>Scrape or commercially exploit our database.</li>
                </ul>

                <h3>6. Our Database and Content</h3>

                <p>
                  The ShengAI database, software, organization of
                  information and platform materials remain the
                  property of ShengAI or their respective owners.
                </p>

                <h3>7. Service Availability</h3>

                <p>
                  We work to keep ShengAI available and reliable,
                  but cannot guarantee uninterrupted service.
                </p>

                <h3>8. Intellectual Property</h3>

                <p>
                  The ShengAI name, branding, interface, software,
                  database structure and original materials are
                  protected by applicable intellectual property laws.
                </p>

                <h3>9. Privacy</h3>

                <p>
                  Our handling of personal information is governed
                  by our Privacy Policy.
                </p>

                <h3>10. Changes to These Terms</h3>

                <p>
                  We may update these Terms when necessary.
                </p>

                <h3>11. Contact</h3>

                <p>
                  Contact the ShengAI team through the platform
                  for questions, suggestions or concerns.
                </p>

                <div className="terms-footer">
                  <strong>
                    By using ShengAI, you acknowledge that you
                    have read, understood and agreed to these
                    Terms of Use.
                  </strong>

                  <span>
                    Sheng is always moving. We help you catch up.
                  </span>

                  <div className="copyright">
                    © 2026 BLOCKSEVEN ECOSYSTEMS. All rights reserved.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =================================================
            SUGGEST NEW SHENG MODAL
            ================================================= */}

        {showSuggestSheng && (
          <div
            className="history-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowSuggestSheng(false);
              }
            }}
          >
            <div className="history-panel suggest-sheng-panel">
              <div className="history-header">
                <div>
                  <h2>Suggest New Sheng</h2>
                  <span>Help grow the Sheng dictionary</span>
                </div>

                <button
                  type="button"
                  className="history-close"
                  onClick={() => {
                    setShowSuggestSheng(false);
                    setSuggestionMessage("");
                  }}
                  aria-label="Close suggestion"
                >
                  ×
                </button>
              </div>

              <form
                className="suggest-sheng-content"
                onSubmit={handleSuggestionSubmit}
              >
                <div className="suggest-field">
                  <label>Sheng word</label>

                  <input
                    type="text"
                    value={suggestionWord}
                    onChange={(event) =>
                      setSuggestionWord(event.target.value)
                    }
                    placeholder="Enter a Sheng word"
                    autoComplete="off"
                    autoCapitalize="none"
                  />
                </div>

                <div className="suggest-field">
                  <label>Related word / meaning</label>

                  <textarea
                    value={suggestionMeaning}
                    onChange={(event) =>
                      setSuggestionMeaning(event.target.value)
                    }
                    placeholder="Enter a word in English, Swahili or Sheng"
                    rows={3}
                  />
                </div>

                <div className="suggest-field">
                  <label>
                    Example <span>Optional</span>
                  </label>

                  <textarea
                    value={suggestionExample}
                    onChange={(event) =>
                      setSuggestionExample(event.target.value)
                    }
                    placeholder="Show us how the word is used..."
                    rows={3}
                  />
                </div>

                {suggestionMessage && (
                  <div
                    className="suggestion-message"
                    role="status"
                  >
                    {suggestionMessage}
                  </div>
                )}

                <button
                  type="submit"
                  className="suggest-submit-btn"
                  disabled={
                    submittingSuggestion ||
                    !suggestionWord.trim() ||
                    !suggestionMeaning.trim()
                  }
                >
                  {submittingSuggestion
                    ? "Submitting..."
                    : "Add to the Streets"}
                </button>

                <small className="suggestion-note">
                  Your suggestion will be reviewed before being
                  added to the Sheng dictionary.
                </small>
              </form>
            </div>
          </div>
        )}

        {/* =================================================
            QUICK SETTINGS BACKGROUND
            ================================================= */}

        <div className="quick-settings-background">

          {/* ROW ONE */}

          <div
            className="quick-settings-tiles-row"
            style={{
              opacity: clamp(progress * 2.4, 0, 1),
            }}
          >
            <button
              type="button"
              className="quick-settings-action quick-settings-action-active row-one"
              onClick={newChat}
            >
              <MessageSquarePlus size={18} />
              <span>New Chat</span>
            </button>

            <button
              type="button"
              className="quick-settings-action row-one"
              onClick={openSubscribe}
            >
              <Crown size={18} />
              <span>Kaa Rada</span>
            </button>
          </div>

          {/* ROW TWO */}

          <div
            className="quick-settings-tiles-row"
            style={{
              opacity: clamp(progress * 2.4 - 0.15, 0, 1),
            }}
          >
            <button
              type="button"
              className="quick-settings-action row-two"
              onClick={openHistory}
            >
              <History size={18} />
              <span>History</span>
            </button>

            <button
              type="button"
              className="quick-settings-action row-two"
              onClick={openAbout}
            >
              <Info size={18} />
              <span>About</span>
            </button>
          </div>

          {/* ROW THREE */}

          <div
            className="quick-settings-tiles-row"
            style={{
              opacity: clamp(progress * 2.4 - 0.15, 0, 1),
            }}
          >
            <button
              type="button"
              className="quick-settings-action row-three"
              onClick={openSuggestSheng}
            >
              <BookPlus size={18} />
              <span>Suggest New Sheng</span>
            </button>

            <button
              type="button"
              className="quick-settings-action row-three"
              onClick={openTerms}
            >
              <ScrollText size={18} />
              <span>Terms Of Use</span>
            </button>
          </div>

          <p>
            <ShinyText
              text="A Block Seven Creation"
              className="ans"
              speed={2}
              shineColor="#fff"
            />
          </p>

          {/* SOCIAL LINKS */}

          <div className="social-links">
            <a
              href="https://www.instagram.com/block.seven_/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
            >
              <FaInstagram size={20} />
            </a>

            <a
              href="https://x.com/memflixcto"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Twitter"
            >
              <FaTwitter size={20} />
            </a>

            <a
              href="https://wa.me/254703983973"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
            >
              <FaWhatsapp size={20} />
            </a>
          </div>
        </div>

        {/* =================================================
            MAIN HOME SCREEN
            ================================================= */}

        <div
          className="quick-settings-home"
          style={{
            transform: `
              translateY(${reveal}px)
              scale(${scale})
            `,
            borderRadius: `
              ${radius}px
              ${radius}px
              0
              0
            `,
            boxShadow:
              progress > 0.02
                ? "0 -14px 30px rgba(0,0,0,0.45)"
                : "none",
          }}
        >
          <div className="home-page-content">

            <div className="hero">

              {/* AURORA BACKGROUND */}

              <Aurora
                colorStops={[
                  "#ff2727",
                  "#f3f6f8",
                  "#7cff67",
                ]}
                blend={0.5}
                amplitude={1}
                speed={1}
              />

              {/* TOP NAVIGATION */}

              <div className="topbar">
                <StaggeredMenu
                  position="right"
                  logoUrl={Logo}
                  menuButtonColor="#fff"
                  openMenuButtonColor="#fff"
                  accentColor="#06bb28"
                  changeMenuColorOnOpen
                  colors={[
                    "#7cff67",
                    "#ff2727",
                  ]}
                  onClick={toggleQuickSettings}
                  onLogoClick={openSubscribe}
                />
              </div>

              {/* =================================================
                  LANDING / CHAT
                  ================================================= */}

              {messages.length === 0 ? (
                <div className="landing">
                  <img
                    src={Logotu}
                    className="hero-log"
                    alt="ShengAI"
                  />

                  <Shuffle
                    text="Meet"
                    className="tit"
                    shuffleDirection="right"
                    duration={0.25}
                  />

                  <ShinyText
                    text="Your AI companion for decoding Kenya's fastest changing language"
                    className="ans"
                    speed={1.5}
                    shineColor="#fff"
                  />
                </div>
              ) : (
                <Chat
                  messages={messages}
                  search={search}
                  deepSearch={handleDeepSearch}
                />
              )}

              {/* =================================================
                  SEARCH + DATABASE DISCOVERY
                  ================================================= */}

              <div
                className={`b2x ${
                  messages.length === 0
                    ? "b2x-centered"
                    : "b2x-bottom"
                } ${
                  query.trim().length > 0
                    ? "b2x-active"
                    : ""
                }`}
              >
                <SearchInput
                  query={query}
                  setQuery={setQuery}
                  placeholder={placeholder}
                  onSearch={handleSearch}
                  categories={categories}
                  activeCategory={activeCategory}
                  onCategorySelect={loadCategoryWordsAndSelect}
                  discoveryWords={discoveryWords}
                  loadingDiscovery={loadingDiscovery}
                />
              </div>

            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Home;
