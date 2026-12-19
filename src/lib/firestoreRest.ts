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

type RunQueryRow = {
  document?: FirestoreDocument;
  readTime?: string;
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

function documentsBase(): string {
  return `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`;
}

function runQueryUrl(): string {
  const url = new URL(`${documentsBase()}:runQuery`);
  url.searchParams.set("key", firebaseConfig.apiKey);
  return url.toString();
}

function pushDocument(documents: FirestoreListDocument[], doc: FirestoreDocument): void {
  const data = decodeFields(doc.fields);
  const id = asString(data.id) || documentId(doc.name);
  documents.push({ id, data });
}

export type FirestoreListDocument = {
  id: string;
  data: Record<string, unknown>;
};

export type FirestoreListRead = {
  documentCount: number;
  documents: FirestoreListDocument[];
};

const PUBLISHED_PAGE_SIZE = 300;

/**
 * Query a catalogue collection for `status == "published"` only.
 * Public rules deny an unfiltered list. This storefront never writes.
 */
export async function queryPublishedFirestoreDocuments(
  collectionName: string,
  failedLabel = collectionName,
): Promise<FirestoreListRead> {
  const documents: FirestoreListDocument[] = [];
  let documentCount = 0;
  let cursor: string | undefined;
  for (;;) {
    const structuredQuery: Record<string, unknown> = {
      from: [{ collectionId: collectionName }],
      where: {
        fieldFilter: {
          field: { fieldPath: "status" },
          op: "EQUAL",
          value: { stringValue: "published" },
        },
      },
      orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
      limit: PUBLISHED_PAGE_SIZE,
    };
    if (cursor) {
      structuredQuery.startAt = {
        values: [{ referenceValue: cursor }],
        before: false,
      };
    }
    const response = await fetch(runQueryUrl(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ structuredQuery }),
    });
    if (!response.ok) {
      throw new Error(`${failedLabel} query failed (${response.status})`);
    }
    const rows = (await response.json()) as RunQueryRow[];
    const page = rows.filter((row) => row.document?.name);
    if (page.length === 0) break;
    // startAt can include the previous page's last document. Skip that cursor row.
    const fresh = cursor ? page.filter((row) => row.document?.name !== cursor) : page;
    if (fresh.length === 0) break;
    for (const row of fresh) {
      const doc = row.document;
      if (!doc?.name) continue;
      documentCount += 1;
      pushDocument(documents, doc);
      cursor = doc.name;
    }
    if (page.length < PUBLISHED_PAGE_SIZE) break;
  }
  return { documentCount, documents };
}

/** True only when the catalogue document is published. */
export function isPublishedStatus(status: unknown): boolean {
  return asString(status) === "published";
}

/** Read one document. Used for catalogue settings the published query cannot list. */
export async function fetchFirestoreDocument(
  path: string,
): Promise<Record<string, unknown> | null> {
  const response = await fetch(`${documentsBase()}/${path}?key=${firebaseConfig.apiKey}`);
  if (response.status === 404 || response.status === 403) return null;
  if (!response.ok) throw new Error(`Document read failed (${response.status})`);
  const doc = (await response.json()) as FirestoreDocument;
  if (!doc.fields) return null;
  return decodeFields(doc.fields);
}
