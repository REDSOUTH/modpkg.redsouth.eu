import { ServerProfileData, ServerSettings } from "@/types";
import { getIndexedDB } from "./indexeddb-storage";

export const SERVERS_INDEX_KEY = "modpkg_servers_index";
const PACK_STORE = "pack_data";
const SERVER_IDB_PREFIX = "__server__";

export const DEFAULT_SERVER_PROFILE: ServerProfileData = {
  ip: "",
  description: "",
  bannerUrl: "",
  logoUrl: "",
  titleImageUrl: "",
  visibility: "public",
  whitelistIds: [],
  news: [],
  maintenance: {
    enabled: false,
    message: "",
    startsAt: "",
    endsAt: "",
  },
};

export function getServersIndex(): ServerSettings[] {
  try {
    const raw = localStorage.getItem(SERVERS_INDEX_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Failed to load servers index", e);
    return [];
  }
}

export function saveServersIndex(servers: ServerSettings[]): void {
  try {
    localStorage.setItem(SERVERS_INDEX_KEY, JSON.stringify(servers));
  } catch (e) {
    console.error("Failed to save servers index", e);
  }
}

export function findServerLinkedToPack(packId?: string | null): ServerSettings | undefined {
  if (!packId) return undefined;
  return getServersIndex().find((s) => s.linkedPackId === packId);
}

export function resolveSafeServerSlug(rawSlug: string, existing: ServerSettings[], excludeId?: string): string {
  let clean = (rawSlug || "server")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9._-]/g, "");
  if (!clean) clean = "server";

  const existingSlugs = new Set(
    existing
      .filter((s) => !excludeId || s.id !== excludeId)
      .map((s) => (s.slug || s.id).toLowerCase())
  );

  if (!existingSlugs.has(clean)) return clean;

  let counter = 2;
  while (existingSlugs.has(`${clean}-${counter}`)) {
    counter++;
  }
  return `${clean}-${counter}`;
}

export function getServerData(serverId: string): ServerProfileData {
  try {
    const raw = localStorage.getItem(`modpkg_server_${serverId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SERVER_PROFILE,
        ...parsed,
        whitelistIds: Array.isArray(parsed.whitelistIds) ? parsed.whitelistIds : [],
        news: Array.isArray(parsed.news) ? parsed.news : [],
        maintenance: {
          enabled: Boolean(parsed.maintenance?.enabled),
          message: parsed.maintenance?.message || "",
          startsAt: parsed.maintenance?.startsAt || "",
          endsAt: parsed.maintenance?.endsAt || "",
        },
      };
    }
  } catch (e) {
    console.error(`Failed to load server data for ${serverId} from localStorage`, e);
  }
  return { ...DEFAULT_SERVER_PROFILE };
}

export async function getServerDataAsync(serverId: string): Promise<ServerProfileData> {
  try {
    const db = await getIndexedDB();
    const record = await new Promise<any>((resolve, reject) => {
      const tx = db.transaction([PACK_STORE], "readonly");
      const store = tx.objectStore(PACK_STORE);
      const req = store.get(`${SERVER_IDB_PREFIX}${serverId}`);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    if (record?.profile) {
      return {
        ...DEFAULT_SERVER_PROFILE,
        ...record.profile,
        whitelistIds: Array.isArray(record.profile.whitelistIds) ? record.profile.whitelistIds : [],
        news: Array.isArray(record.profile.news) ? record.profile.news : [],
        maintenance: {
          enabled: Boolean(record.profile.maintenance?.enabled),
          message: record.profile.maintenance?.message || "",
          startsAt: record.profile.maintenance?.startsAt || "",
          endsAt: record.profile.maintenance?.endsAt || "",
        },
      };
    }
  } catch (e) {
    console.warn(`IndexedDB read failed for server ${serverId}, falling back to localStorage:`, e);
  }
  return getServerData(serverId);
}

export function saveServerData(serverId: string, profile: ServerProfileData): void {
  // Always persist full data (including WebP images) to IndexedDB
  getIndexedDB()
    .then(
      (db) =>
        new Promise<void>((resolve, reject) => {
          const tx = db.transaction([PACK_STORE], "readwrite");
          const store = tx.objectStore(PACK_STORE);
          const req = store.put({
            id: `${SERVER_IDB_PREFIX}${serverId}`,
            profile,
            updatedAt: new Date().toISOString(),
          });
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        })
    )
    .catch((err) => {
      console.error(`Failed to save server data to IndexedDB for ${serverId}:`, err);
    });

  // Also attempt lightweight fallback to localStorage
  try {
    localStorage.setItem(`modpkg_server_${serverId}`, JSON.stringify(profile));
  } catch {
    // Expected if large WebP banners exceed localStorage quota; IndexedDB holds full data
  }
}

export function deleteServerStorage(serverId: string): void {
  getIndexedDB()
    .then(
      (db) =>
        new Promise<void>((resolve, reject) => {
          const tx = db.transaction([PACK_STORE], "readwrite");
          const store = tx.objectStore(PACK_STORE);
          const req = store.delete(`${SERVER_IDB_PREFIX}${serverId}`);
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        })
    )
    .catch((err) => {
      console.error(`Failed to delete server data from IndexedDB for ${serverId}:`, err);
    });

  try {
    localStorage.removeItem(`modpkg_server_${serverId}`);
  } catch {
    // Ignore
  }
}
