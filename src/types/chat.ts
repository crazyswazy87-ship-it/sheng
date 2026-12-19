export interface ChatResult {
  word?: string;
  english?: string;
  swahili?: string;
  englishMeaning?: string;
  swahiliMeaning?: string;
  category?: string;
}

export type ChatMessage =
  | {
      id: string;
      type: "user";
      text: string;
    }
  | {
      id: string;
      type: "assistant";
      result: ChatResult;
    };