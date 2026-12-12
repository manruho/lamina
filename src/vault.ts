import { createStore, get, set, promisifyRequest } from "idb-keyval";
import { type Deck, uid } from "./model";
import { valid } from "./files";

// Use the original idb-keyval store so pre-library documents stay accessible.
const db = createStore("keyval-store", "keyval");
const active = "lamina:active";
const docs = "lamina:deck:";
const versions = "lamina:version:";
const key = (id: string) => docs + id;
export type DocumentRef = { deck: Deck; revision: string; modified: number };
export type Version = DocumentRef & { label: string; automatic: boolean };
type RecordData = Deck & { localRevision?: string; modified?: number };
function unpack(record: RecordData): DocumentRef {
  const { localRevision, modified, ...deck } = record;
  if (!valid(deck)) throw Error("Invalid local presentation");
  return { deck, revision: localRevision ?? "", modified: modified ?? 0 };
}
export async function lastOpened() {
  const id = await get<string>(active, db);
  if (!id) return;
  const record = await get<RecordData>(key(id), db);
  return record && unpack(record);
}
export async function findDocuments() {
  return db(
    "readonly",
    (store) =>
      new Promise<DocumentRef[]>((resolve, reject) => {
        const list: DocumentRef[] = [];
        const cursor = store.openCursor(
          IDBKeyRange.bound(docs, docs + "\uffff"),
        );
        cursor.onerror = () => reject(cursor.error);
        cursor.onsuccess = () => {
          const row = cursor.result;
          if (!row)
            return resolve(list.sort((a, b) => b.modified - a.modified));
          try {
            list.push(unpack(row.value));
          } catch {
            /* Skip unreadable legacy documents. */
          }
          row.continue();
        };
      }),
  );
}
function prefix(id: string) {
  return versions + id + ":";
}
export function historyOf(id: string) {
  const stem = prefix(id);
  return db("readonly", (store) =>
    promisifyRequest<Version[]>(
      store.getAll(IDBKeyRange.bound(stem, stem + "\uffff")),
    ),
  ).then((entries) => entries.sort((a, b) => b.modified - a.modified));
}
export async function checkpoint(deck: Deck, label: string, automatic = false) {
  const entry: Version = {
    deck,
    revision: uid(),
    modified: Date.now(),
    label,
    automatic,
  };
  const stem = prefix(deck.id);
  await set(stem + entry.revision, entry, db);
  if (automatic) {
    const old = (await historyOf(deck.id)).filter((v) => v.automatic).slice(8);
    if (old.length)
      await db("readwrite", (store) => {
        old.forEach((v) => store.delete(stem + v.revision));
        return promisifyRequest(store.transaction);
      });
  }
}
// Each editing session owns a compare-and-swap token. Read and write it in
// the same transaction so two tabs starting from one revision cannot clobber
// each other, even if the second tab receives no focus/storage event.
export class Writer {
  private opened = false;
  private current: string;
  private fork?: string;
  private previous?: Deck;
  private lastCheckpoint = 0;
  private existing: boolean;
  constructor(source?: DocumentRef) {
    this.current = source?.revision ?? "";
    this.previous = source?.deck;
    this.existing = !!source;
  }
  adopt(deck: Deck) {
    return new Writer({ deck, revision: this.current, modified: Date.now() });
  }
  async save(deck: Deck): Promise<Deck | undefined> {
    const first = !this.opened;
    this.opened = true;
    if (first && this.previous === deck) {
      await set(active, deck.id, db);
      return;
    }
    const stamp = uid();
    let result: Deck | undefined;
    let next: Deck = deck;
    await db("readwrite", (store) => {
      const request = store.get(key(this.fork ?? deck.id));
      request.onsuccess = () => {
        const row = request.result as RecordData | undefined;
        if (
          (row?.localRevision ?? "") !== this.current ||
          (!row && this.existing)
        ) {
          this.fork = uid();
        }
        if (this.fork)
          next = result = {
            ...deck,
            id: this.fork,
            title: deck.title + "（競合コピー）",
          };
        store.put(
          { ...next, localRevision: stamp, modified: Date.now() },
          key(next.id),
        );
        store.put(next.id, active);
      };
      const tx = store.transaction;
      return new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => {
          this.current = stamp;
          this.existing = true;
          if (
            !this.fork &&
            this.previous &&
            Date.now() - this.lastCheckpoint > 300000
          ) {
            this.lastCheckpoint = Date.now();
            void checkpoint(this.previous, "自動保存", true).catch(() => {});
          }
          this.previous = next;
          resolve();
        };
        tx.onabort = () => reject(tx.error);
      });
    });
    return result;
  }
}
