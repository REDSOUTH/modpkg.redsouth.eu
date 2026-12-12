import { ReleaseChannel } from "@/types";

/**
 * Increments a version string following SemVer conventions while preserving a leading "v" prefix if present.
 */
export function bumpSemver(currentVersion: string, part: "patch" | "minor" | "major"): string {
  const raw = (currentVersion || "v1.0.0").trim();
  const hasV = raw.toLowerCase().startsWith("v");
  const withoutV = hasV ? raw.slice(1) : raw;
  const match = withoutV.match(/^(\d+)\.(\d+)(?:\.(\d+))?/);

  if (!match) {
    return part === "major" ? "v2.0.0" : part === "minor" ? "v1.1.0" : "v1.0.1";
  }

  let major = parseInt(match[1], 10);
  let minor = parseInt(match[2], 10);
  let patch = match[3] !== undefined ? parseInt(match[3], 10) : 0;

  if (part === "major") {
    major += 1;
    minor = 0;
    patch = 0;
  } else if (part === "minor") {
    minor += 1;
    patch = 0;
  } else {
    patch += 1;
  }

  return `${hasV ? "v" : ""}${major}.${minor}.${patch}`;
}

export interface ReleaseChannelStyle {
  labelKey: string;
  shortLabel: string;
  badgeClass: string;
  dotClass: string;
}

export const RELEASE_CHANNEL_STYLES: Record<ReleaseChannel, ReleaseChannelStyle> = {
  release: {
    labelKey: "packSettings.channelRelease",
    shortLabel: "R",
    badgeClass: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
    dotClass: "bg-emerald-500",
  },
  beta: {
    labelKey: "packSettings.channelBeta",
    shortLabel: "B",
    badgeClass: "bg-amber-500/15 text-amber-500 border-amber-500/30",
    dotClass: "bg-amber-500",
  },
  alpha: {
    labelKey: "packSettings.channelAlpha",
    shortLabel: "A",
    badgeClass: "bg-rose-500/15 text-rose-500 border-rose-500/30",
    dotClass: "bg-rose-500",
  },
};

export function normalizeReleaseChannel(channel?: string): ReleaseChannel {
  if (channel === "beta" || channel === "alpha") return channel;
  return "release";
}

export function formatLoaderName(loader?: string): string {
  if (!loader) return "";
  const lower = loader.toLowerCase().trim();
  if (lower === "fabric") return "Fabric";
  if (lower === "forge") return "Forge";
  if (lower === "neoforge") return "NeoForge";
  if (lower === "quilt") return "Quilt";
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}
