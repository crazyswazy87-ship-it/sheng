import {
  databases,
  DATABASE_ID,
  SHENG_COLLECTION_ID,
  SUBSCRIBERS_COLLECTION_ID,
  SHENGTEZO_COLLECTION_ID,
} from "./config";

import { ID, Query } from "appwrite";

/**
 * The app's existing vocabulary document fields.
 * trendingScore is read defensively because its exact Appwrite attribute
 * name should match the one configured in your collection.
 */
export type ShengWordDocument = {
  $id: string;
  word?: string;
  english?: string;
  swahili?: string;
  aliases?: string[];
  englishMeaning?: string;
  swahiliMeaning?: string;
  category?: string;
  example?: string;
  examples?: string | string[];
  usage?: string;
  trendingScore?: number;
  trending_score?: number;
  trendScore?: number;
  score?: number;
  [key: string]: unknown;
};

export const searchWord = async (search: string) => {
  const query = search.trim().toLowerCase();
  if (!query) {
    return { documents: [], total: 0 };
  }

  return databases.listDocuments(
    DATABASE_ID,
    SHENG_COLLECTION_ID,
    [
      Query.or([
        Query.equal("word", query),
        Query.equal("english", query),
        Query.equal("swahili", query),
        Query.contains("aliases", [query]),
        Query.search("englishMeaning", query),
        Query.search("swahiliMeaning", query),
      ]),
      Query.limit(25),
    ]
  );
};

export const getWordsByCategory = async (category: string) => {
  const queries =
    category === "all"
      ? [Query.limit(1000)]
      : [Query.equal("category", category), Query.limit(1000)];

  const response = await databases.listDocuments(
    DATABASE_ID,
    SHENG_COLLECTION_ID,
    queries
  );

  return response.documents as unknown as ShengWordDocument[];
};

/**
 * One read for the discovery panel. The UI derives distinct categories,
 * trending words and contextual prompts from these returned documents.
 * Avoids making one Appwrite request per category.
 */
export const getDiscoveryWords = async () => {
  const response = await databases.listDocuments(
    DATABASE_ID,
    SHENG_COLLECTION_ID,
    [Query.limit(1000)]
  );

  return response.documents as unknown as ShengWordDocument[];
};

export const getWordByName = async (word: string) => {
  const query = word.trim().toLowerCase();

  if (!query) return null;

  const response = await databases.listDocuments(
    DATABASE_ID,
    SHENG_COLLECTION_ID,
    [
      Query.or([
        Query.equal("word", query),
        Query.contains("aliases", [query]),
      ]),
      Query.limit(1),
    ]
  );

  return (response.documents[0] as unknown as ShengWordDocument) ?? null;
};

export const subscribeToShengDrops = async (email: string) => {
  return await databases.createDocument(
    DATABASE_ID,
    SUBSCRIBERS_COLLECTION_ID,
    ID.unique(),
    { email }
  );
};

export const createShengSuggestion = async ({
  word,
  meaning,
  example,
}: {
  word: string;
  meaning: string;
  example?: string;
}) => {
  const cleanWord = word.trim();
  const cleanMeaning = meaning.trim();
  const cleanExample = example?.trim() || "";

  if (!cleanWord || !cleanMeaning) {
    throw new Error("Word and meaning are required.");
  }

  try {
    return await databases.createDocument(
      DATABASE_ID,
      SHENGTEZO_COLLECTION_ID,
      ID.unique(),
      {
        word: cleanWord,
        meaning: cleanMeaning,
        example: cleanExample,
        status: "pending",
      }
    );
  } catch (error) {
    console.error("Failed to submit Sheng suggestion:", error);
    throw error;
  }
};
