import {
  databases,
  DATABASE_ID,
  SHENG_COLLECTION_ID,
  SUBSCRIBERS_COLLECTION_ID,
  SHENGTEZO_COLLECTION_ID,
  SHENG_METRICS_COLLECTION_ID,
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


/** Per-word engagement totals stored in the existing sheng_metrics collection. */
export type ShengMetrics = {
  $id?: string;
  wordId: string;
  downloads: number;
  shares: number;
  saves: number;
};

const emptyShengMetrics = (wordId: string): ShengMetrics => ({
  wordId, downloads: 0, shares: 0, saves: 0,
});

const findShengMetrics = async (wordId: string) => {
  const response = await databases.listDocuments(
    DATABASE_ID,
    SHENG_METRICS_COLLECTION_ID,
    [Query.equal("wordId", wordId), Query.limit(1)]
  );
  return response.documents[0] as unknown as ShengMetrics | undefined;
};

const getOrCreateShengMetrics = async (wordId: string) => {
  const existing = await findShengMetrics(wordId);
  if (existing) return existing;
  try {
    return await databases.createDocument(
      DATABASE_ID,
      SHENG_METRICS_COLLECTION_ID,
      ID.unique(),
      { wordId, downloads: 0, shares: 0, saves: 0 }
    ) as unknown as ShengMetrics;
  } catch (error) {
    const createdConcurrently = await findShengMetrics(wordId);
    if (createdConcurrently) return createdConcurrently;
    throw error;
  }
};

export const getShengMetrics = async (wordId: string): Promise<ShengMetrics> => {
  const cleanWordId = wordId.trim();
  if (!cleanWordId) throw new Error("A word identifier is required.");
  const metrics = await findShengMetrics(cleanWordId);
  return metrics ? {
    ...metrics,
    wordId: cleanWordId,
    downloads: Number(metrics.downloads ?? 0),
    shares: Number(metrics.shares ?? 0),
    saves: Number(metrics.saves ?? 0),
  } : emptyShengMetrics(cleanWordId);
};

export const recordShengDownload = async (wordId: string): Promise<ShengMetrics> => {
  const cleanWordId = wordId.trim();
  if (!cleanWordId) throw new Error("A word identifier is required.");
  const metrics = await getOrCreateShengMetrics(cleanWordId);
  if (!metrics.$id) throw new Error("The Sheng metrics document has no ID.");
  const updated = await databases.incrementDocumentAttribute(
    DATABASE_ID, SHENG_METRICS_COLLECTION_ID, metrics.$id, "downloads", 1
  );
  return {
    ...(updated as unknown as ShengMetrics),
    wordId: cleanWordId,
    downloads: Number(updated.downloads ?? Number(metrics.downloads ?? 0) + 1),
    shares: Number(updated.shares ?? metrics.shares ?? 0),
    saves: Number(updated.saves ?? metrics.saves ?? 0),
  };
};

export const recordShengShare = async (wordId: string): Promise<ShengMetrics> => {
  const cleanWordId = wordId.trim();
  const metrics = await getOrCreateShengMetrics(cleanWordId);
  if (!metrics.$id) throw new Error("The Sheng metrics document has no ID.");
  const updated = await databases.incrementDocumentAttribute(
    DATABASE_ID, SHENG_METRICS_COLLECTION_ID, metrics.$id, "shares", 1
  );
  return {
    ...(updated as unknown as ShengMetrics),
    wordId: cleanWordId,
    downloads: Number(updated.downloads ?? metrics.downloads ?? 0),
    shares: Number(updated.shares ?? Number(metrics.shares ?? 0) + 1),
    saves: Number(updated.saves ?? metrics.saves ?? 0),
  };
};

export const setShengSaved = async (
  wordId: string,
  isSaved: boolean
): Promise<ShengMetrics> => {
  const cleanWordId = wordId.trim();
  const metrics = await getOrCreateShengMetrics(cleanWordId);
  if (!metrics.$id) throw new Error("The Sheng metrics document has no ID.");
  const currentSaves = Number(metrics.saves ?? 0);
  if (!isSaved && currentSaves <= 0) return { ...metrics, saves: 0 };

  const updated = isSaved
    ? await databases.incrementDocumentAttribute(
        DATABASE_ID, SHENG_METRICS_COLLECTION_ID, metrics.$id, "saves", 1
      )
    : await databases.decrementDocumentAttribute(
        DATABASE_ID, SHENG_METRICS_COLLECTION_ID, metrics.$id, "saves", 1, 0
      );

  return {
    ...(updated as unknown as ShengMetrics),
    wordId: cleanWordId,
    downloads: Number(updated.downloads ?? metrics.downloads ?? 0),
    shares: Number(updated.shares ?? metrics.shares ?? 0),
    saves: Number(updated.saves ?? (isSaved ? currentSaves + 1 : currentSaves - 1)),
  };
};
