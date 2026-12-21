
import ClickSpark from "../ClickSpark";
import shengai from "../../../public/assets/icons/botsheng.png";
import ShinyText from "../ShinyText";
import Shuffle from "../Shuffle";
import { useEffect, useRef, useState } from "react";
import { Bookmark, Check, Copy, Share2, X } from "lucide-react";
import { FaInstagram, FaRedditAlien, FaWhatsapp, FaXTwitter } from "react-icons/fa6";
import { getShengMetrics, recordShengShare, setShengSaved, type ShengMetrics } from "../../appwrite/api";
import "./shengCardActions.css";
import { GoChevronDown } from "react-icons/go";
import Strands from "../Strands";

type ChatContent = {
  $id?: string;
  english?: string;
  swahili?: string;
  englishMeaning?: string;
  swahiliMeaning?: string;
  aliases?: string[];
};

type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  content: string | ChatContent | null;
  loading?: boolean;
  searchedWord?: string;
};

type ChatProps = {
  messages: ChatMessage[];
  search: (word: string) => void;
  deepSearch?: (word: string) => void;
};

type ExpandedState = {
  english: boolean;
  swahili: boolean;
};


const savedKey = (wordId: string) => `sheng:saved:${wordId}`;

const getShareUrl = (word: string) =>
  `${window.location.origin}/word/${encodeURIComponent(word)}`;

const copyText = async (value: string) => {
  if (navigator.clipboard?.writeText && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  if (!copied) throw new Error("Clipboard access is unavailable.");
};

const CardActions = ({ word, wordId: rawWordId }: { word: string; wordId: string }) => {
  const wordId = rawWordId.trim();
  const shareUrl = getShareUrl(word);
  const [metrics, setMetrics] = useState<ShengMetrics>({
    wordId, downloads: 0, shares: 0, saves: 0,
  });
  const [isSaved, setIsSaved] = useState(() => {
    try { return window.localStorage.getItem(savedKey(wordId)) === "true"; }
    catch { return false; }
  });
  const [saveBusy, setSaveBusy] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    getShengMetrics(wordId).then((value) => {
      if (active) setMetrics(value);
    }).catch((error) => console.error("Could not load Sheng metrics:", error));
    return () => { active = false; };
  }, [wordId]);

  const saveWord = async () => {
    if (saveBusy) return;
    const nextSaved = !isSaved;
    setSaveBusy(true);
    setNotice("");
    try {
      const value = await setShengSaved(wordId, nextSaved);
      setMetrics(value);
      setIsSaved(nextSaved);
      try {
        if (nextSaved) window.localStorage.setItem(savedKey(wordId), "true");
        else window.localStorage.removeItem(savedKey(wordId));
      } catch { /* Appwrite remains the source of the aggregate count. */ }
    } catch (error) {
      console.error("Could not update Sheng save:", error);
      setNotice("Couldn't update your save. Please try again.");
    } finally {
      setSaveBusy(false);
    }
  };

  const trackShare = async () => setMetrics(await recordShengShare(wordId));

  const copyLink = async () => {
    try {
      await copyText(shareUrl);
      await trackShare();
      setNotice("Link copied.");
    } catch (error) {
      console.error("Could not copy Sheng link:", error);
      setNotice("Couldn't copy the link. Check clipboard permissions.");
    }
  };

  const shareTo = async (target: "whatsapp" | "x" | "reddit" | "instagram") => {
    const text = `Discover “${word}” on Sheng — Reading the streets.`;
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(text);

    if (target === "instagram") {
      if (!navigator.share) {
        setNotice("Instagram sharing needs a browser with the device share sheet.");
        return;
      }
      try {
        await navigator.share({ title: `${word} — Sheng`, text, url: shareUrl });
        await trackShare();
        setShareOpen(false);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        console.error("Instagram device sharing failed:", error);
        setNotice("Your device couldn't open its share sheet.");
      }
      return;
    }

    const targetUrl = target === "whatsapp"
      ? `https://wa.me/?text=${encodedText}%20${encodedUrl}`
      : target === "x"
        ? `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`
        : `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedText}`;

    const popup = window.open(targetUrl, "_blank");
    if (!popup) {
      setNotice("Your browser blocked the share window. Allow pop-ups and try again.");
      return;
    }
    popup.opener = null;
    try {
      await trackShare();
      setShareOpen(false);
    } catch (error) {
      console.error("Could not record Sheng share:", error);
      setNotice("The share opened, but its count couldn't be updated.");
    }
  };

  return (
    <>
      <div className="sheng-card-actions" aria-label="Save and share this Sheng word">
        <button
          type="button"
          className={`sheng-card-action${isSaved ? " is-saved" : ""}`}
          onClick={saveWord}
          disabled={saveBusy}
          aria-pressed={isSaved}
          aria-label={isSaved ? "Remove saved word" : "Save word"}
        >
          {isSaved ? <Check size={16} /> : <Bookmark size={16} />}
          <span>{isSaved ? "Saved" : "Save"}</span>
          <span className="sheng-action-count">{metrics.saves}</span>
        </button>
        <button
          type="button"
          className="sheng-card-action"
          onClick={() => { setNotice(""); setShareOpen(true); }}
          aria-haspopup="dialog"
          aria-expanded={shareOpen}
          aria-label={`Share word, ${metrics.shares} shares`}
        >
          <Share2 size={16} />
          <span>Share</span>
          <span className="sheng-action-count">{metrics.shares}</span>
        </button>
      </div>

      {notice && !shareOpen && <p className="sheng-action-notice" role="status">{notice}</p>}

      {shareOpen && (
        <div
          className="sheng-share-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShareOpen(false);
          }}
        >
          <section className="sheng-share-dialog" role="dialog" aria-modal="true" aria-labelledby={`share-title-${wordId}`}>
            <div className="sheng-share-dialog-heading">
              <div>
                <h3 id={`share-title-${wordId}`}>Share this word</h3>
                <p>Send “{word}” to your people.</p>
              </div>
              <button type="button" className="sheng-share-close" onClick={() => setShareOpen(false)} aria-label="Close share dialog">
                <X size={18} />
              </button>
            </div>
            <button type="button" className="sheng-copy-link" onClick={copyLink}>
              <span className="sheng-share-platform-icon"><Copy size={17} /></span>
              <span className="sheng-share-platform-copy">
                <strong>Copy link</strong>
                <small>Copy the permanent word link</small>
              </span>
              <Copy size={15} className="sheng-copy-trailing" />
            </button>
            <div className="sheng-share-platforms">
              <button type="button" onClick={() => void shareTo("instagram")} disabled={!navigator.share}>
                <FaInstagram size={19} /><span>Instagram</span>
                {!navigator.share && <small>Mobile share</small>}
              </button>
              <button type="button" onClick={() => void shareTo("whatsapp")}>
                <FaWhatsapp size={19} /><span>WhatsApp</span>
              </button>
              <button type="button" onClick={() => void shareTo("x")}>
                <FaXTwitter size={18} /><span>X</span>
              </button>
              <button type="button" onClick={() => void shareTo("reddit")}>
                <FaRedditAlien size={19} /><span>Reddit</span>
              </button>
            </div>
            {notice && <p className="sheng-action-notice" role="status">{notice}</p>}
            <p className="sheng-share-footnote">
              Instagram uses your device’s share sheet. Other platforms open their official share composer.
            </p>
          </section>
        </div>
      )}
    </>
  );
};

const Chat = ({ messages, search, deepSearch }: ChatProps) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  const [expanded, setExpanded] = useState<
    Record<number, ExpandedState>
  >({});

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  useEffect(() => {
    const latestMessage = messages[messages.length - 1];

    if (
      !latestMessage ||
      latestMessage.role !== "assistant" ||
      latestMessage.loading ||
      !latestMessage.content ||
      typeof latestMessage.content === "string"
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setExpanded((previous) => ({
        ...previous,
        [latestMessage.id]: {
          english: true,
          swahili: true,
        },
      }));
    }, 1501);

    return () => window.clearTimeout(timer);
  }, [messages]);

  const toggleLanguage = (
    messageId: number,
    language: keyof ExpandedState
  ) => {
    setExpanded((previous) => ({
      ...previous,
      [messageId]: {
        english: previous[messageId]?.english ?? false,
        swahili: previous[messageId]?.swahili ?? false,
        [language]: !(previous[messageId]?.[language] ?? false),
      },
    }));
  };

  return (
    <div className="maasai">
      <ClickSpark
        sparkColor="#ffffff"
        sparkSize={10}
        sparkRadius={15}
        sparkCount={8}
        duration={400}
      >
        <div className="chat-window">
          {messages.map((message) => {
            const content =
              typeof message.content === "object" &&
              message.content !== null
                ? message.content
                : null;

            const word = message.searchedWord || content?.english || "";
            const wordId = content?.$id || word.trim().toLowerCase();

            return (
              <div key={message.id} className="message-row">

                {/* USER MESSAGE */}

                {message.role === "user" && (
                  <div className="sender-msg">
                    {typeof message.content === "string"
                      ? message.content
                      : ""}
                  </div>
                )}

                {/* ASSISTANT MESSAGE */}

                {message.role === "assistant" && (
                  <div className="reply-msg">

                    {message.loading ? (
                      <div className="loader">
                        <Strands
                          colors={[
                            "#7cff67",
                            "#ff2727",
                            "#5798f4",
                          ]}
                          count={3}
                          speed={1.7}
                          amplitude={1.9}
                          waviness={1}
                          thickness={1.0}
                          glow={2.6}
                          taper={4}
                          spread={1}
                          intensity={0.6}
                          saturation={3}
                          opacity={1}
                          scale={0.9}
                          glass
                          refraction={1}
                          dispersion={1}
                          glassSize={0.55}
                          hueShift={0}
                        />

                        <ShinyText
                          text=" Reading the Streets"
                          className="ans"
                          speed={1}
                          shineColor="#fff"
                        />
                      </div>
                    ) : content ? (
                      <>
                        {/* SHAREABLE SHENG CARD */}

                        <div
                          className="share-card-visual"
                          data-share-card
                        >
                          <img
                            src={shengai}
                            alt="Sheng AI"
                            className="molio"
                          />

                          <div className="trns">

                            {/* ENGLISH */}

                            <div className="english-trans">
                              <div
                                className="lang-header"
                                onClick={() =>
                                  toggleLanguage(
                                    message.id,
                                    "english"
                                  )
                                }
                                role="button"
                                tabIndex={0}
                                onKeyDown={(event) => {
                                  if (
                                    event.key === "Enter" ||
                                    event.key === " "
                                  ) {
                                    event.preventDefault();
                                    toggleLanguage(
                                      message.id,
                                      "english"
                                    );
                                  }
                                }}
                                aria-expanded={
                                  expanded[message.id]?.english ?? false
                                }
                              >
                                <span className="eng">
                                  English
                                </span>

                                <GoChevronDown
                                  className={
                                    expanded[message.id]?.english
                                      ? "arrow rotate"
                                      : "arrow"
                                  }
                                />
                              </div>

                              <div className="mattopa">
                                <Shuffle
                                  text={content.english ?? ""}
                                  className="descript"
                                  shuffleDirection="right"
                                  duration={0.25}
                                />

                                {expanded[message.id]?.english && (
                                  <p className="meaning">
                                    {content.englishMeaning ?? ""}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* SWAHILI */}

                            <div className="swahili-trans">
                              <div
                                className="lang-header"
                                onClick={() =>
                                  toggleLanguage(
                                    message.id,
                                    "swahili"
                                  )
                                }
                                role="button"
                                tabIndex={0}
                                onKeyDown={(event) => {
                                  if (
                                    event.key === "Enter" ||
                                    event.key === " "
                                  ) {
                                    event.preventDefault();
                                    toggleLanguage(
                                      message.id,
                                      "swahili"
                                    );
                                  }
                                }}
                                aria-expanded={
                                  expanded[message.id]?.swahili ?? false
                                }
                              >
                                <span className="swa">
                                  Swahili
                                </span>

                                <GoChevronDown
                                  className={
                                    expanded[message.id]?.swahili
                                      ? "arrow rotate"
                                      : "arrow"
                                  }
                                />
                              </div>

                              <div className="mattopa">
                                <Shuffle
                                  text={content.swahili ?? ""}
                                  className="descript"
                                  shuffleDirection="right"
                                  duration={0.25}
                                />

                                {expanded[message.id]?.swahili && (
                                  <p className="meaning">
                                    {content.swahiliMeaning ?? ""}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* SHENG ALIASES */}

                            <div className="sheng-trans">
                              <span className="slang">
                                Also in

                                <div className="angel">
                                  <div className="io">S</div>
                                  <div className="oi">H</div>
                                  <div className="oo">E</div>
                                  <div className="ii">N</div>
                                  <div className="ioi">G</div>
                                </div>
                              </span>

                              <div className="shengz">
                                {content.aliases?.map(
                                  (word, index) => (
                                    <button
                                      key={`${word}-${index}`}
                                      type="button"
                                      className="alias-button"
                                      onClick={() => search(word)}
                                    >
                                      <ShinyText
                                        text={word}
                                        className="ans"
                                        speed={1}
                                        shineColor="#fff"
                                      />
                                    </button>
                                  )
                                )}
                              </div>
                            </div>

                          </div>
                        </div>

                        {word && <CardActions key={wordId} word={word} wordId={wordId} />}
                      </>
                    ) : (

                      /* NO RESULT */

                      <div className="no-result">
                        <img
                          src={shengai}
                          alt="Sheng AI"
                          className="molio"
                        />

                        <div className="trns">
                          <h3 className="no-rada">
                            No street record found!
                          </h3>

                          <p className="no-rada-text">
                            Looks like you've invented a new Sheng word.
                          </p>

                          <button
                            type="button"
                            className="deep-search-btn"
                            onClick={() => {
                              if (
                                deepSearch &&
                                message.searchedWord
                              ) {
                                deepSearch(message.searchedWord);
                              }
                            }}
                            disabled={
                              !deepSearch ||
                              !message.searchedWord
                            }
                          >
                            <span className="deep-search-icon">
                              ⌁
                            </span>

                            <span className="deep-search-copy">
                              <strong>Deep Search</strong>
                              <small>
                                Dig deeper into the streets
                              </small>
                            </span>

                            <span className="deep-search-arrow">
                              →
                            </span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <div ref={bottomRef} />
        </div>
      </ClickSpark>
    </div>
  );
};

export default Chat;
