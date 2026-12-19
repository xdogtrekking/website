import { firebaseConfig } from "@/lib/firebase";

type FirestoreValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  nullValue?: null;
  timestampValue?: string;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
};

type FirestoreDocument = {
  name?: string;
  fields?: Record<string, FirestoreValue>;
};

type ListResponse = {
  documents?: FirestoreDocument[];
  nextPageToken?: string;
};

function decodeValue(value: FirestoreValue | undefined): unknown {
  if (!value) return undefined;
  if (value.stringValue !== undefined) return value.stringValue;
  if (value.integerValue !== undefined) return Number(value.integerValue);
  if (value.doubleValue !== undefined) return value.doubleValue;
  if (value.booleanValue !== undefined) return value.booleanValue;
  if (value.nullValue !== undefined) return null;
  if (value.timestampValue !== undefined) return value.timestampValue;
  if (value.arrayValue) return (value.arrayValue.values ?? []).map((item) => decodeValue(item));
  if (value.mapValue) {
    const fields = value.mapValue.fields ?? {};
    const out: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(fields)) out[key] = decodeValue(nested);
    return out;
  }
  return undefined;
}

function decodeFields(fields: Record<string, FirestoreValue> | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;
  for (const [key, value] of Object.entries(fields)) out[key] = decodeValue(value);
  return out;
}

export function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function asBoolean(value: unknown): boolean {
  return value === true;
}

export function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

export function asNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function documentId(name: string | undefined): string {
  if (!name) return "";
  const parts = name.split("/");
  return parts[parts.length - 1] ?? "";
}

function documentsUrl(collectionName: string, pageToken?: string): string {
  const url = new URL(
    `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/${collectionName}`,
  );
  url.searchParams.set("pageSize", "300");
  url.searchParams.set("key", firebaseConfig.apiKey);
  if (pageToken) url.searchParams.set("pageToken", pageToken);
  return url.toString();
}

export type FirestoreListDocument = {
  id: string;
  data: Record<string, unknown>;
};

export type FirestoreListRead = {
  documentCount: number;
  documents: FirestoreListDocument[];
};

/** GET a Firestore collection. This storefront never writes. */
export async function listFirestoreDocuments(
  collectionName: string,
  failedLabel = collectionName,
): Promise<FirestoreListRead> {
  const documents: FirestoreListDocument[] = [];
  let documentCount = 0;
  let pageToken: string | undefined;
  do {
    const response = await fetch(documentsUrl(collectionName, pageToken), { method: "GET" });
    if (!response.ok) {
      throw new Error(`${failedLabel} list failed (${response.status})`);
    }
    const body = (await response.json()) as ListResponse;
    for (const doc of body.documents ?? []) {
      documentCount += 1;
      const data = decodeFields(doc.fields);
      const id = asString(data.id) || documentId(doc.name);
      documents.push({ id, data });
    }
    pageToken = body.nextPageToken;
  } while (pageToken);
  return { documentCount, documents };
}
