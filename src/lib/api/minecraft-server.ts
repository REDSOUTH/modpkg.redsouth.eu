export interface MinecraftServerStatus {
  online: boolean;
  host: string;
  playersOnline: number;
  playersMax: number;
  playerNames: string[];
  motd: string;
  versionName?: string;
  icon?: string;
}

/**
 * Fetches live Java server status via the public mcstatus.io API (no backend required).
 */
export async function fetchMinecraftServerStatus(ip: string): Promise<MinecraftServerStatus> {
  const cleanIp = ip.trim();
  if (!cleanIp) {
    return {
      online: false,
      host: "",
      playersOnline: 0,
      playersMax: 0,
      playerNames: [],
      motd: "",
    };
  }

  try {
    const res = await fetch(`https://api.mcstatus.io/v2/status/java/${encodeURIComponent(cleanIp)}`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const online = Boolean(data?.online);
    const list: any[] = Array.isArray(data?.players?.list) ? data.players.list : [];
    const playerNames = list
      .map((p) => p?.name_clean || p?.name_raw || p?.name)
      .filter((n): n is string => Boolean(n));

    return {
      online,
      host: cleanIp,
      playersOnline: Number(data?.players?.online || 0),
      playersMax: Number(data?.players?.max || 0),
      playerNames,
      motd: String(data?.motd?.clean || "").trim(),
      versionName: data?.version?.name_clean || data?.version?.name_raw || undefined,
      icon: typeof data?.icon === "string" && data.icon.startsWith("data:") ? data.icon : undefined,
    };
  } catch {
    return {
      online: false,
      host: cleanIp,
      playersOnline: 0,
      playersMax: 0,
      playerNames: [],
      motd: "",
    };
  }
}
