import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Copy,
  Check,
  Globe,
  EyeOff,
  Lock,
  Users,
  Newspaper,
  Tag,
  Layers,
  Info,
  ArrowLeft,
  Pin,
  Server,
  Loader2,
  Pencil,
  RefreshCw,
  Wrench,
  Calendar,
  Eye,
  Settings,
  Package,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/common/action-button";
import { MarkdownContent } from "@/components/common/markdown-content";
import { ContentTypeIcon } from "@/components/common/content-type-icon";
import { ProviderIcon } from "@/components/common/provider-icon";
import { ServerProfileModal } from "@/pages/editor/components/server-profile-modal";
import { usePack } from "@/context/pack-context";
import { getPackagesIndex, getPackDataAsync, PackExclusiveData } from "@/lib/storage/package-storage";
import {
  getServersIndex,
  getServerDataAsync,
  DEFAULT_SERVER_PROFILE,
} from "@/lib/storage/server-storage";
import { fetchMinecraftServerStatus, MinecraftServerStatus } from "@/lib/api/minecraft-server";
import { RELEASE_CHANNEL_STYLES, normalizeReleaseChannel, formatLoaderName } from "@/lib/versions";
import { PackSettings, ServerProfileData, ServerSettings } from "@/types";
import { toast } from "sonner";

function formatMaintenanceDate(value?: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ServerPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { switchPack } = usePack();

  const [isLoading, setIsLoading] = useState(true);
  const [server, setServer] = useState<ServerSettings | null>(null);
  const [profile, setProfile] = useState<ServerProfileData | null>(null);
  const [linkedPack, setLinkedPack] = useState<PackSettings | null>(null);
  const [linkedPackData, setLinkedPackData] = useState<PackExclusiveData | null>(null);

  const [serverStatus, setServerStatus] = useState<MinecraftServerStatus | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);

  const [activeTab, setActiveTab] = useState<"overview" | "news" | "versions" | "content">("overview");
  const [showUnlistedVersions, setShowUnlistedVersions] = useState(false);
  const [copiedIp, setCopiedIp] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);

  const loadStatus = async (ip?: string) => {
    if (!ip?.trim()) {
      setServerStatus(null);
      return;
    }
    setIsLoadingStatus(true);
    const res = await fetchMinecraftServerStatus(ip);
    setServerStatus(res);
    setIsLoadingStatus(false);
  };

  const loadLinkedPack = async (packId?: string) => {
    if (!packId) {
      setLinkedPack(null);
      setLinkedPackData(null);
      return;
    }
    const found = getPackagesIndex().find((p) => p.id === packId) || null;
    setLinkedPack(found);
    if (found) {
      const pData = await getPackDataAsync(found.id);
      setLinkedPackData(pData);
    } else {
      setLinkedPackData(null);
    }
  };

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);

    const servers = getServersIndex();
    const target = servers.find(
      (s) =>
        s.slug.toLowerCase() === (slug || "").toLowerCase() ||
        s.id.toLowerCase() === (slug || "").toLowerCase()
    );

    if (!target) {
      setServer(null);
      setProfile(null);
      setLinkedPack(null);
      setLinkedPackData(null);
      setIsLoading(false);
      return;
    }

    document.title = `${target.name} — MODPKG Server`;

    Promise.all([
      getServerDataAsync(target.id),
      loadLinkedPack(target.linkedPackId),
    ]).then(([srvData]) => {
      if (!mounted) return;
      setServer(target);
      const prof: ServerProfileData = {
        ...DEFAULT_SERVER_PROFILE,
        ...srvData,
        ip: srvData.ip ?? target.ip ?? "",
        visibility: srvData.visibility ?? target.visibility ?? "public",
      };
      setProfile(prof);
      setIsLoading(false);
      loadStatus(prof.ip);
    });

    return () => {
      mounted = false;
    };
  }, [slug]);

  const handleCopyIp = () => {
    if (!profile?.ip) return;
    navigator.clipboard.writeText(profile.ip);
    setCopiedIp(true);
    toast.success("IP copiada al portapapeles");
    setTimeout(() => setCopiedIp(false), 2000);
  };

  const handleLaunchApp = () => {
    if (!server) return;
    const deepLink = `redsouth://server/${encodeURIComponent(server.slug || server.id)}`;
    toast.info(`Abriendo ${deepLink}...`, {
      description: "En Fase 3 la REDSOUTH App capturará este enlace para instalar y lanzar la instancia.",
    });
    try {
      window.location.href = deepLink;
    } catch {
      // Ignore
    }
  };

  const handleEditPack = () => {
    if (!linkedPack) return;
    switchPack(linkedPack.id);
    navigate("/editor");
  };

  if (isLoading) {
    return (
      <div className="flex-1 min-h-[calc(100dvh-65px)] flex items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="w-5 h-5 animate-spin text-[#FE5000]" />
        <span className="text-sm">Cargando servidor...</span>
      </div>
    );
  }

  if (!server || !profile) {
    return (
      <div className="flex-1 min-h-[calc(100dvh-65px)] flex flex-col items-center justify-center gap-4 px-6 text-center">
        <Server className="w-12 h-12 text-muted-foreground/40" />
        <h1 className="text-2xl font-bold text-foreground">Servidor no encontrado</h1>
        <p className="text-sm text-muted-foreground max-w-md">
          No se encontró ningún MODPKG Server con la ruta <span className="font-mono text-foreground">/server/{slug}</span>.
        </p>
        <Button
          onClick={() => navigate("/servers")}
          className="bg-[#FE5000] hover:bg-[#E04700] text-white rounded-xl px-5 h-10 font-semibold border-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Ir a Mis Servers
        </Button>
      </div>
    );
  }

  // Versions offered by the server from the linked MODPKG
  const offeredSet = new Set(
    server.offeredVersions && server.offeredVersions.length > 0
      ? server.offeredVersions
      : linkedPack?.versions || []
  );
  const allOfferedVersions = linkedPack
    ? [...(linkedPack.versions || [])].reverse().filter((v) => offeredSet.has(v))
    : [];
  const unlistedCount = allOfferedVersions.filter((v) => linkedPackData?.releases?.[v]?.listed === false).length;
  const visibleVersions = showUnlistedVersions
    ? allOfferedVersions
    : allOfferedVersions.filter((v) => linkedPackData?.releases?.[v]?.listed !== false);

  const effectiveLatest = server.latestVersion || allOfferedVersions[0] || linkedPack?.currentVersion;
  const latestRelease = effectiveLatest ? linkedPackData?.releases?.[effectiveLatest] : undefined;
  const installedItems = latestRelease?.installedContent || linkedPackData?.installedContent || [];
  const heroMcVersion = latestRelease?.minecraft || linkedPack?.mcVersion;
  const heroLoader = latestRelease?.loader?.type || linkedPack?.loader;

  const sortedNews = [...profile.news].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const isMaintenanceActive = Boolean(profile.maintenance?.enabled);

  const visibilityBadge =
    profile.visibility === "private"
      ? { label: "Privado", icon: Lock, className: "bg-rose-500/15 text-rose-400 border-rose-500/30" }
      : profile.visibility === "unlisted"
      ? { label: "No listado", icon: EyeOff, className: "bg-amber-500/15 text-amber-400 border-amber-500/30" }
      : { label: "Público", icon: Globe, className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" };
  const VisIcon = visibilityBadge.icon;

  return (
    <div className="relative flex-1 flex flex-col min-h-[calc(100vh-65px)]">
      {/* Full-screen background banner (behind header & content, covered by opaque footer) */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-zinc-950">
        {profile.bannerUrl ? (
          <motion.img
            src={profile.bannerUrl}
            alt={server.name}
            initial={{ scale: 1.07, opacity: 0.45 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full object-cover"
          />
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            className="w-full h-full bg-gradient-to-br from-[#FE5000]/25 via-zinc-900 to-zinc-950"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-transparent" />
      </div>

      {/* Hero Section (generous banner showcase with bottom gradient fade) */}
      <div className="relative z-10 w-full">
        <div className="absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-background via-background/55 to-transparent pointer-events-none" />
        <div className="relative max-w-6xl mx-auto px-6 pt-6 pb-10 flex flex-col justify-between min-h-[420px] sm:min-h-[500px] gap-12">
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-2 flex-wrap"
          >
            <ActionButton
              color="zinc"
              size="md"
              icon={<ArrowLeft className="w-4 h-4" />}
              label="Servers"
              tooltip="Ir a mis MODPKG Servers"
              onClick={() => navigate("/servers")}
            />
            <ActionButton
              color="orange"
              size="md"
              icon={<Settings className="w-4 h-4" />}
              label="Configurar"
              tooltip="Configurar servidor (branding, MODPKG, IP, noticias, mantenimiento)"
              onClick={() => setIsConfigOpen(true)}
            />
            {linkedPack && (
              <ActionButton
                color="zinc"
                size="md"
                icon={<Pencil className="w-4 h-4" />}
                label="Editor"
                tooltip={`Editar ${linkedPack.name} en el editor`}
                onClick={handleEditPack}
              />
            )}
          </motion.div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div className="flex items-end gap-4 min-w-0">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-card border-2 border-border overflow-hidden shadow-2xl shrink-0 flex items-center justify-center"
              >
                {profile.logoUrl ? (
                  <img src={profile.logoUrl} alt={`${server.name} logo`} className="w-full h-full object-cover" />
                ) : (
                  <Server className="w-12 h-12 text-[#FE5000]" />
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col gap-2 min-w-0 pb-1"
              >
                {profile.titleImageUrl ? (
                  <img
                    src={profile.titleImageUrl}
                    alt={server.name}
                    className="h-16 sm:h-20 max-w-[420px] object-contain object-left drop-shadow-2xl"
                  />
                ) : (
                  <h1 className="text-4xl sm:text-5xl font-extrabold text-foreground tracking-tight truncate drop-shadow-lg">
                    {server.name}
                  </h1>
                )}
                <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${visibilityBadge.className}`}>
                    <VisIcon className="w-3 h-3" />
                    {visibilityBadge.label}
                  </span>
                  {linkedPack ? (
                    <>
                      <span className="font-mono">Minecraft {heroMcVersion}</span>
                      <span>•</span>
                      <span>{formatLoaderName(heroLoader)}</span>
                      {effectiveLatest && (
                        <>
                          <span>•</span>
                          <span className="font-mono text-[#FE5000] font-semibold">{effectiveLatest}</span>
                        </>
                      )}
                    </>
                  ) : (
                    <span>Sin MODPKG vinculado</span>
                  )}
                </div>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-2 shrink-0 flex-wrap"
            >
              <Button
                type="button"
                onClick={handleLaunchApp}
                className="h-11 px-5 rounded-xl bg-gradient-to-r from-[#ff2a2a] to-[#ff9d00] hover:brightness-110 text-white font-semibold gap-2 shadow-lg shadow-[#ff4d00]/25 border-0 cursor-pointer transition-all active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" />
                Jugar en REDSOUTH App
              </Button>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Content area seamlessly blended with hero bottom gradient */}
      <div className="relative z-10 flex-1 bg-background pt-4 pb-16">
      {/* Maintenance Banner */}
      {isMaintenanceActive && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-6xl mx-auto px-6 mb-6"
        >
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0 text-amber-500">
                <Wrench className="w-4 h-4" />
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-bold text-amber-500">Servidor en mantenimiento</span>
                <p className="text-xs text-foreground/85">
                  {profile.maintenance?.message || "Estamos realizando tareas de mantenimiento. Volveremos pronto."}
                </p>
              </div>
            </div>
            {(profile.maintenance?.startsAt || profile.maintenance?.endsAt) && (
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-amber-500/90 bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/20 shrink-0">
                <Calendar className="w-3.5 h-3.5" />
                <span>
                  {formatMaintenanceDate(profile.maintenance?.startsAt) || "Ahora"}
                  {profile.maintenance?.endsAt ? ` → ${formatMaintenanceDate(profile.maintenance.endsAt)}` : ""}
                </span>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-5">
          <div className="grid grid-cols-4 gap-1 p-1 bg-muted/70 dark:bg-[#141414] border border-border dark:border-[#262626] rounded-xl relative">
            {[
              { id: "overview" as const, label: "Resumen", icon: Info },
              { id: "news" as const, label: `Noticias (${sortedNews.length})`, icon: Newspaper },
              { id: "versions" as const, label: `Versiones (${visibleVersions.length})`, icon: Tag },
              { id: "content" as const, label: `Contenido (${installedItems.length})`, icon: Layers },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="server-active-tab"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 bg-card dark:bg-[#222222] rounded-lg shadow-sm border border-border dark:border-[#333333]"
                    />
                  )}
                  <Icon className={`relative z-10 w-3.5 h-3.5 ${active ? "text-[#FE5000]" : ""}`} />
                  <span className="relative z-10 truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
          {activeTab === "overview" && (
            <motion.div
              key="tab-overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-4"
            >
              <div className="p-5 rounded-2xl bg-card border border-border">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                  Acerca del servidor
                </h2>
                <p className="text-sm text-foreground/90 whitespace-pre-line leading-relaxed">
                  {profile.description || "Este servidor aún no tiene descripción."}
                </p>
              </div>

              {sortedNews.length > 0 && (
                <div className="p-5 rounded-2xl bg-card border border-border flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Última noticia
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab("news")}
                      className="text-xs font-semibold text-[#FE5000] hover:underline cursor-pointer"
                    >
                      Ver todas
                    </button>
                  </div>
                  {sortedNews[0].imageUrl && (
                    <img
                      src={sortedNews[0].imageUrl}
                      alt={sortedNews[0].title}
                      className="w-full h-44 object-cover rounded-xl border border-border"
                    />
                  )}
                  <div className="flex items-center gap-2 flex-wrap">
                    {sortedNews[0].linkedVersion && (
                      <button
                        type="button"
                        onClick={() => setActiveTab("versions")}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-muted dark:bg-[#141414] border border-border hover:border-[#FE5000] text-muted-foreground hover:text-[#FE5000] cursor-pointer"
                      >
                        <Tag className="w-2.5 h-2.5 text-[#FE5000]" />
                        {sortedNews[0].linkedVersion}
                      </button>
                    )}
                    <h3 className="text-base font-bold text-foreground">{sortedNews[0].title}</h3>
                  </div>
                  <MarkdownContent content={sortedNews[0].content} />
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "news" && (
            <motion.div
              key="tab-news"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-3"
            >
              {sortedNews.length === 0 ? (
                <div className="p-10 rounded-2xl bg-card border border-dashed border-border text-center text-sm text-muted-foreground">
                  No hay noticias publicadas todavía.
                </div>
              ) : (
                sortedNews.map((item, idx) => (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, delay: Math.min(idx * 0.05, 0.25), ease: [0.22, 1, 0.36, 1] }}
                    className="p-5 rounded-2xl bg-card border border-border flex flex-col gap-3"
                  >
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-48 object-cover rounded-xl border border-border"
                      />
                    )}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        {item.pinned && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FE5000]/15 text-[#FE5000]">
                            <Pin className="w-3 h-3" />
                            Fijada
                          </span>
                        )}
                        {item.linkedVersion && (
                          <button
                            type="button"
                            onClick={() => setActiveTab("versions")}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-muted dark:bg-[#141414] border border-border hover:border-[#FE5000] text-muted-foreground hover:text-[#FE5000] cursor-pointer"
                          >
                            <Tag className="w-2.5 h-2.5 text-[#FE5000]" />
                            {item.linkedVersion}
                          </button>
                        )}
                        <h3 className="text-base font-bold text-foreground">{item.title}</h3>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <MarkdownContent content={item.content} />
                  </motion.article>
                ))
              )}
            </motion.div>
          )}

          {activeTab === "versions" && (
            <motion.div
              key="tab-versions"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-2.5"
            >
              {!linkedPack ? (
                <div className="p-10 rounded-2xl bg-card border border-dashed border-border text-center flex flex-col items-center gap-3">
                  <Package className="w-8 h-8 text-muted-foreground/40" />
                  <p className="text-sm text-muted-foreground">
                    Este servidor aún no tiene ningún MODPKG vinculado.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setIsConfigOpen(true)}
                    className="bg-[#FE5000] hover:bg-[#E04700] text-white rounded-xl h-9 px-4 text-xs font-semibold border-0 cursor-pointer"
                  >
                    Vincular MODPKG
                  </Button>
                </div>
              ) : (
                <>
                  {unlistedCount > 0 && (
                    <div className="flex items-center justify-between px-1 pb-1">
                      <span className="text-xs text-muted-foreground">
                        {showUnlistedVersions
                          ? `Mostrando todas (${allOfferedVersions.length})`
                          : `${unlistedCount} versión${unlistedCount === 1 ? "" : "es"} no listada${unlistedCount === 1 ? "" : "s"} oculta${unlistedCount === 1 ? "" : "s"}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowUnlistedVersions((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
                          showUnlistedVersions
                            ? "bg-amber-500/15 border-amber-500/40 text-amber-500"
                            : "bg-card border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {showUnlistedVersions ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>Vista Admin</span>
                      </button>
                    </div>
                  )}

                  {visibleVersions.length === 0 ? (
                    <div className="p-10 rounded-2xl bg-card border border-dashed border-border text-center text-sm text-muted-foreground">
                      No hay versiones ofrecidas para el launcher.
                    </div>
                  ) : (
                    visibleVersions.map((ver, idx) => {
                      const rel = linkedPackData?.releases?.[ver];
                      const channel = normalizeReleaseChannel(rel?.releaseType);
                      const style = RELEASE_CHANNEL_STYLES[channel];
                      const relMc = rel?.minecraft || linkedPack.mcVersion;
                      const relLoader = rel?.loader?.type || linkedPack.loader;
                      const count = rel?.installedContent?.length ?? 0;
                      const isLatest = ver === effectiveLatest;

                      return (
                        <motion.div
                          key={ver}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.24, delay: Math.min(idx * 0.04, 0.24), ease: [0.22, 1, 0.36, 1] }}
                          className={`p-4 rounded-2xl bg-card border flex flex-col gap-1.5 transition-colors ${
                            isLatest ? "border-[#FE5000]/50" : "border-border hover:border-border/80"
                          }`}
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold text-sm text-foreground">{ver}</span>
                            {isLatest && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FE5000]/15 text-[#FE5000]">
                                Latest
                              </span>
                            )}
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${style.badgeClass}`}>
                              {t(style.labelKey)}
                            </span>
                            {rel?.listed === false && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                                <EyeOff className="w-3 h-3" />
                                No listada
                              </span>
                            )}
                            {rel?.title && <span className="text-xs font-medium text-foreground/90">{rel.title}</span>}
                          </div>
                          <div className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
                            <span className="font-mono">Minecraft {relMc}</span>
                            <span>•</span>
                            <span className="capitalize">{relLoader}</span>
                            <span>•</span>
                            <span>{t("packSettings.itemsCountShort", { count })}</span>
                          </div>
                          {rel?.changelog && (
                            <p className="text-xs text-muted-foreground/90 whitespace-pre-line pt-1 border-t border-border/50 mt-1">
                              {rel.changelog}
                            </p>
                          )}
                        </motion.div>
                      );
                    })
                  )}
                </>
              )}
            </motion.div>
          )}

          {activeTab === "content" && (
            <motion.div
              key="tab-content"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
            >
              {installedItems.length === 0 ? (
                <div className="sm:col-span-2 p-10 rounded-2xl bg-card border border-dashed border-border text-center text-sm text-muted-foreground">
                  {linkedPack ? "La versión latest aún no tiene contenido añadido." : "Vincula un MODPKG para mostrar el contenido."}
                </div>
              ) : (
                installedItems.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: Math.min(idx * 0.025, 0.28), ease: [0.22, 1, 0.36, 1] }}
                    className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:border-[#FE5000]/40 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-lg bg-muted border border-border overflow-hidden flex items-center justify-center shrink-0">
                      {item.iconUrl && item.iconUrl !== "/logo.svg" ? (
                        <img src={item.iconUrl} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <ContentTypeIcon type={item.contentType} iconClassName="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="text-sm font-semibold text-foreground truncate">{item.name}</span>
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <ProviderIcon provider={item.provider} size="sm" />
                        <span className="truncate">{item.versionName || item.versionId}</span>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </motion.div>
          )}
          </AnimatePresence>
        </div>

        {/* Right: Live Server Status & Linked Pack */}
        <motion.aside
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col gap-4"
        >
          <div className="p-5 rounded-2xl bg-card border border-border flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Users className="w-4 h-4 text-[#FE5000]" />
                Estado del servidor
              </span>
              {profile.ip && (
                <button
                  type="button"
                  onClick={() => loadStatus(profile.ip)}
                  disabled={isLoadingStatus}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Actualizar"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingStatus ? "animate-spin" : ""}`} />
                </button>
              )}
            </div>

            {profile.ip && (
              <button
                type="button"
                onClick={handleCopyIp}
                title="Copiar IP"
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-muted dark:bg-[#141414] border border-border hover:border-[#FE5000] text-xs font-mono text-foreground transition-colors cursor-pointer group"
              >
                <span className="truncate">{profile.ip}</span>
                {copiedIp ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-muted-foreground group-hover:text-[#FE5000] shrink-0 transition-colors" />
                )}
              </button>
            )}

            {isMaintenanceActive ? (
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                  <Wrench className="w-3 h-3" />
                  Mantenimiento
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  {serverStatus?.online ? `${serverStatus.playersOnline} / ${serverStatus.playersMax}` : "—"}
                </span>
              </div>
            ) : !profile.ip ? (
              <p className="text-xs text-muted-foreground">
                No se ha configurado ninguna IP de servidor todavía.
              </p>
            ) : isLoadingStatus ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#FE5000]" />
                Consultando estado...
              </div>
            ) : serverStatus?.online ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    Online
                  </span>
                  <span className="font-mono text-sm font-bold text-foreground">
                    {serverStatus.playersOnline} / {serverStatus.playersMax}
                  </span>
                </div>
                {serverStatus.motd && (
                  <p className="text-xs text-muted-foreground bg-muted dark:bg-[#141414] p-2.5 rounded-xl border border-border">
                    {serverStatus.motd}
                  </p>
                )}
                {serverStatus.playerNames.length > 0 && (
                  <div className="flex flex-col gap-1.5 pt-1 border-t border-border/60">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Jugadores online ({serverStatus.playerNames.length})
                    </span>
                    <div className="flex flex-col gap-1.5 max-h-60 overflow-y-auto custom-scrollbar pr-0.5">
                      {serverStatus.playerNames.map((name, idx) => (
                        <motion.div
                          key={name}
                          initial={{ opacity: 0, x: 8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.22, delay: Math.min(idx * 0.03, 0.25), ease: [0.22, 1, 0.36, 1] }}
                          className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-muted dark:bg-[#141414] border border-border hover:border-[#FE5000]/40 transition-colors"
                        >
                          <img
                            src={`https://mc-heads.net/avatar/${encodeURIComponent(name)}/32`}
                            alt={name}
                            className="w-6 h-6 rounded-md object-cover bg-zinc-800 shrink-0 [image-rendering:pixelated]"
                            loading="lazy"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src =
                                "https://mc-heads.net/avatar/MHF_Steve/32";
                            }}
                          />
                          <span className="text-xs font-mono font-medium text-foreground truncate">
                            {name}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-500 border border-rose-500/30">
                  Offline
                </span>
                <span className="text-xs text-muted-foreground font-mono">0 / 0</span>
              </div>
            )}
          </div>

          {linkedPack && (
            <div className="p-5 rounded-2xl bg-card border border-border flex flex-col gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Package className="w-4 h-4 text-[#FE5000]" />
                MODPKG Vinculado
              </span>
              <span className="text-sm font-bold text-foreground truncate">{linkedPack.name}</span>
              <span className="text-[11px] font-mono text-muted-foreground">
                Minecraft {heroMcVersion} - {formatLoaderName(linkedPack.loader)} · {effectiveLatest}
              </span>
            </div>
          )}

          {profile.visibility === "private" && (
            <div className="p-5 rounded-2xl bg-card border border-border flex flex-col gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#FE5000]" />
                Whitelist
              </span>
              <p className="text-xs text-muted-foreground">
                {profile.whitelistIds.length} cuenta{profile.whitelistIds.length === 1 ? "" : "s"} de REDSOUTH autorizada{profile.whitelistIds.length === 1 ? "" : "s"}.
              </p>
            </div>
          )}
        </motion.aside>
      </div>
      </div>

      <ServerProfileModal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
        server={server}
        onSaved={(updatedServer, updatedProfile) => {
          setServer(updatedServer);
          setProfile(updatedProfile);
          loadStatus(updatedProfile.ip);
          loadLinkedPack(updatedServer.linkedPackId);
        }}
      />
    </div>
  );
}
