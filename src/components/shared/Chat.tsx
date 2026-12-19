
import ClickSpark from "../ClickSpark";
import shengai from "../../../public/assets/icons/botsheng.png";
import ShinyText from "../ShinyText";
import Shuffle from "../Shuffle";
import { useEffect, useRef, useState } from "react";
import { Download, Link2, Share2 } from "lucide-react";
import { downloadShengCard, shareShengCard } from "./shareCardExport";
import { GoChevronDown } from "react-icons/go";
import Strands from "../Strands";

type ChatContent = {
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

  const getShareUrl = (word: string) =>
    `${window.location.origin}/word/${encodeURIComponent(word)}`;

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

                        {/* SHARE ACTIONS */}

                        <div
                          className="sheng-share-actions"
                          aria-label="Share Sheng card"
                        >
                          {/* DOWNLOAD PNG */}

                          <button
                            type="button"
                            className="sheng-share-action"
                            onClick={async (event) => {
                              const card = event.currentTarget
                                .closest(".reply-msg")
                                ?.querySelector<HTMLElement>(
                                  "[data-share-card]"
                                );

                              if (!card) return;

                              try {
                                await downloadShengCard(
                                  card,
                                  message.searchedWord ||
                                    content.english ||
                                    "sheng-word"
                                );
                              } catch (error) {
                                console.error(
                                  "Could not export Sheng card:",
                                  error
                                );
                              }
                            }}
                          >
                            <Download size={14} />
                            <span>PNG</span>
                          </button>

                          {/* COPY EMBEDDED URL */}

                          <button
                            type="button"
                            className="sheng-share-action"
                            onClick={async () => {
                              const word =
                                message.searchedWord ||
                                content.english ||
                                "sheng-word";

                              const url = getShareUrl(word);

                              try {
                                await navigator.clipboard.writeText(
                                  url
                                );
                              } catch (error) {
                                console.error(
                                  "Could not copy Sheng link:",
                                  error
                                );
                              }
                            }}
                          >
                            <Link2 size={14} />
                            <span>Copy link</span>
                          </button>

                          {/* NATIVE SHARE */}

                          <button
                            type="button"
                            className="sheng-share-action"
                            onClick={async (event) => {
                              const card = event.currentTarget
                                .closest(".reply-msg")
                                ?.querySelector<HTMLElement>(
                                  "[data-share-card]"
                                );

                              if (!card) return;

                              const word =
                                message.searchedWord ||
                                content.english ||
                                "sheng-word";

                              const url = getShareUrl(word);

                              try {
                                await shareShengCard(
                                  card,
                                  word,
                                  url
                                );
                              } catch (error) {
                                if (
                                  error instanceof Error &&
                                  error.name === "AbortError"
                                ) {
                                  return;
                                }

                                console.error(
                                  "Could not share Sheng card:",
                                  error
                                );
                              }
                            }}
                          >
                            <Share2 size={14} />
                            <span>Share</span>
                          </button>
                        </div>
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
