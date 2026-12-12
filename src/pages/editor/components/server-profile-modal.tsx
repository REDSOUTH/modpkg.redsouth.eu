import { useState, useEffect, useRef, ChangeEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ActionButton } from "@/components/common/action-button";
import { MarkdownContent } from "@/components/common/markdown-content";
import {
  Server,
  X,
  Image as ImageIcon,
  Globe,
  EyeOff,
  Lock,
  Newspaper,
  Plus,
  Trash2,
  Pin,
  Pencil,
  Upload,
  Check,
  Loader2,
  Users,
  ShieldCheck,
  Wrench,
  Tag,
  Eye,
  Package,
} from "lucide-react";
import { toast } from "sonner";
import { usePack } from "@/context/pack-context";
import {
  getServersIndex,
  saveServersIndex,
  getServerDataAsync,
  saveServerData,
  DEFAULT_SERVER_PROFILE,
} from "@/lib/storage/server-storage";
import { compressImageToWebP } from "@/lib/image-utils";
import { fetchMinecraftServerStatus, MinecraftServerStatus } from "@/lib/api/minecraft-server";
import { formatLoaderName } from "@/lib/versions";
import { ServerNewsItem, ServerProfileData, ServerSettings, ServerVisibility } from "@/types";

export interface ServerProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  server: ServerSettings;
  onSaved?: (server: ServerSettings, profile: ServerProfileData) => void;
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
      {children}
    </label>
  );
}

export function ServerProfileModal({
  isOpen,
  onClose,
  server,
  onSaved,
}: ServerProfileModalProps) {
  const { packagesList } = usePack();

  const [activeTab, setActiveTab] = useState<"branding" | "modpkg" | "server" | "news">("branding");
  const [serverName, setServerName] = useState<string>(server.name);
  const [linkedPackId, setLinkedPackId] = useState<string>(server.linkedPackId || "none");
  const [offeredVersions, setOfferedVersions] = useState<string[]>(server.offeredVersions || []);
  const [latestVersion, setLatestVersion] = useState<string>(server.latestVersion || "");
  const [profile, setProfile] = useState<ServerProfileData>(DEFAULT_SERVER_PROFILE);

  const [newWhitelistId, setNewWhitelistId] = useState<string>("");
  const [isTestingIp, setIsTestingIp] = useState<boolean>(false);
  const [pingResult, setPingResult] = useState<MinecraftServerStatus | null>(null);

  const [newsFormMode, setNewsFormMode] = useState<"none" | "create" | "edit">("none");
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [newsTitle, setNewsTitle] = useState<string>("");
  const [newsContent, setNewsContent] = useState<string>("");
  const [newsImageUrl, setNewsImageUrl] = useState<string>("");
  const [newsLinkedVersion, setNewsLinkedVersion] = useState<string>("none");
  const [newsPinned, setNewsPinned] = useState<boolean>(false);
  const [newsEditorView, setNewsEditorView] = useState<"write" | "preview">("write");

  const bannerInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const titleImgInputRef = useRef<HTMLInputElement>(null);
  const newsImgInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;
    if (isOpen && server?.id) {
      setActiveTab("branding");
      setServerName(server.name);
      setLinkedPackId(server.linkedPackId || "none");
      setOfferedVersions(server.offeredVersions || []);
      setLatestVersion(server.latestVersion || "");
      setNewsFormMode("none");
      setPingResult(null);
      setNewWhitelistId("");

      getServerDataAsync(server.id).then((data) => {
        if (!mounted) return;
        setProfile({
          ...DEFAULT_SERVER_PROFILE,
          ...data,
          ip: data.ip ?? server.ip ?? "",
          visibility: data.visibility ?? server.visibility ?? "public",
          whitelistIds: Array.isArray(data.whitelistIds) ? data.whitelistIds : [],
          news: Array.isArray(data.news) ? data.news : [],
          maintenance: {
            enabled: Boolean(data.maintenance?.enabled),
            message: data.maintenance?.message ?? "",
            startsAt: data.maintenance?.startsAt ?? "",
            endsAt: data.maintenance?.endsAt ?? "",
          },
        });
      });
    }
    return () => {
      mounted = false;
    };
  }, [isOpen, server?.id]);

  const selectedPack =
    linkedPackId !== "none" ? packagesList.find((p) => p.id === linkedPackId) : undefined;
  const packVersions = selectedPack ? [...(selectedPack.versions || [selectedPack.currentVersion])].reverse() : [];

  const handleLinkedPackChange = (newPackId: string) => {
    setLinkedPackId(newPackId);
    if (newPackId === "none") {
      setOfferedVersions([]);
      setLatestVersion("");
      return;
    }
    const p = packagesList.find((item) => item.id === newPackId);
    if (p) {
      const vers = p.versions || [p.currentVersion];
      setOfferedVersions([...vers]);
      setLatestVersion(p.currentVersion || vers[0] || "");
    }
  };

  const toggleOfferedVersion = (ver: string) => {
    setOfferedVersions((prev) => {
      const exists = prev.includes(ver);
      const next = exists ? prev.filter((v) => v !== ver) : [...prev, ver];
      if (!next.includes(latestVersion)) {
        setLatestVersion(next[next.length - 1] || "");
      }
      return next;
    });
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    field: "bannerUrl" | "logoUrl" | "titleImageUrl" | "newsImageUrl",
    maxWidth: number
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToWebP(file, maxWidth, 0.84);
      if (field === "newsImageUrl") {
        setNewsImageUrl(compressed);
      } else {
        setProfile((prev) => ({ ...prev, [field]: compressed }));
      }
      toast.success("Imagen optimizada (WebP)");
    } catch (err: any) {
      toast.error(err?.message || "Error al procesar la imagen");
    } finally {
      e.target.value = "";
    }
  };

  const handleTestIp = async () => {
    if (!profile.ip?.trim()) return;
    setIsTestingIp(true);
    setPingResult(null);
    const status = await fetchMinecraftServerStatus(profile.ip);
    setPingResult(status);
    setIsTestingIp(false);
  };

  const handleAddWhitelist = () => {
    const cleaned = newWhitelistId.trim();
    if (!cleaned) return;
    if (!profile.whitelistIds.includes(cleaned)) {
      setProfile((prev) => ({ ...prev, whitelistIds: [...prev.whitelistIds, cleaned] }));
    }
    setNewWhitelistId("");
  };

  const openCreateNews = () => {
    setNewsFormMode("create");
    setEditingNewsId(null);
    setNewsTitle("");
    setNewsContent("");
    setNewsImageUrl("");
    setNewsLinkedVersion("none");
    setNewsPinned(false);
    setNewsEditorView("write");
  };

  const openEditNews = (item: ServerNewsItem) => {
    setNewsFormMode("edit");
    setEditingNewsId(item.id);
    setNewsTitle(item.title);
    setNewsContent(item.content);
    setNewsImageUrl(item.imageUrl || "");
    setNewsLinkedVersion(item.linkedVersion || "none");
    setNewsPinned(Boolean(item.pinned));
    setNewsEditorView("write");
  };

  const handleSaveNewsItem = () => {
    if (!newsTitle.trim() || !newsContent.trim()) return;
    const now = new Date().toISOString();
    const resolvedLinkedVersion = newsLinkedVersion !== "none" ? newsLinkedVersion : undefined;

    if (newsFormMode === "create") {
      const newItem: ServerNewsItem = {
        id: `news-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: newsTitle.trim(),
        content: newsContent.trim(),
        imageUrl: newsImageUrl.trim() || undefined,
        linkedVersion: resolvedLinkedVersion,
        pinned: newsPinned,
        createdAt: now,
        updatedAt: now,
      };
      setProfile((prev) => ({ ...prev, news: [newItem, ...prev.news] }));
    } else if (newsFormMode === "edit" && editingNewsId) {
      setProfile((prev) => ({
        ...prev,
        news: prev.news.map((n) =>
          n.id === editingNewsId
            ? {
                ...n,
                title: newsTitle.trim(),
                content: newsContent.trim(),
                imageUrl: newsImageUrl.trim() || undefined,
                linkedVersion: resolvedLinkedVersion,
                pinned: newsPinned,
                updatedAt: now,
              }
            : n
        ),
      }));
    }
    setNewsFormMode("none");
    setEditingNewsId(null);
  };

  const handleSave = () => {
    const cleanProfile: ServerProfileData = {
      ...profile,
      ip: profile.ip?.trim() || "",
      description: profile.description?.trim() || "",
      maintenance: {
        enabled: Boolean(profile.maintenance?.enabled),
        message: profile.maintenance?.message?.trim() || "",
        startsAt: profile.maintenance?.startsAt || "",
        endsAt: profile.maintenance?.endsAt || "",
      },
    };
    saveServerData(server.id, cleanProfile);

    const updatedServer: ServerSettings = {
      ...server,
      name: serverName.trim() || server.name,
      ip: cleanProfile.ip || undefined,
      visibility: cleanProfile.visibility,
      linkedPackId: linkedPackId !== "none" ? linkedPackId : undefined,
      offeredVersions: linkedPackId !== "none" ? offeredVersions : [],
      latestVersion: linkedPackId !== "none" ? latestVersion || undefined : undefined,
      maintenanceEnabled: Boolean(cleanProfile.maintenance?.enabled),
      updatedAt: new Date().toISOString(),
    };

    const list = getServersIndex();
    const nextList = list.map((s) => (s.id === server.id ? updatedServer : s));
    saveServersIndex(nextList);

    onSaved?.(updatedServer, cleanProfile);
    toast.success("Configuración del servidor guardada");
    onClose();
  };

  const visibilityOptions: { id: ServerVisibility; label: string; desc: string; icon: React.ElementType }[] = [
    { id: "public", label: "Público", desc: "Accesible para cualquiera con la URL", icon: Globe },
    { id: "unlisted", label: "No listado", desc: "Solo visible con el enlace directo", icon: EyeOff },
    { id: "private", label: "Privado", desc: "Whitelist por REDSOUTH Account ID", icon: Lock },
  ];

  const maintenance = profile.maintenance || { enabled: false, message: "", startsAt: "", endsAt: "" };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        hideClose
        className="sm:max-w-3xl bg-card border border-border p-0 gap-0 overflow-hidden shadow-2xl rounded-2xl text-foreground"
      >
        <DialogHeader className="p-5 px-6 border-b border-border flex flex-row items-center justify-between space-y-0 shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            <Server className="w-7 h-7 text-[#FE5000] shrink-0" />
            <div className="flex flex-col text-left min-w-0">
              <DialogTitle className="text-foreground text-lg font-bold leading-tight">
                Configurar Server
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                {server.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Cerrar"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </DialogHeader>

        {/* Tabs */}
        <div className="px-6 pt-4 pb-0 shrink-0">
          <div className="grid grid-cols-4 gap-1 p-1 bg-muted/70 dark:bg-[#141414] border border-border dark:border-[#262626] rounded-xl">
            {[
              { id: "branding" as const, label: "Identidad", icon: ImageIcon },
              { id: "modpkg" as const, label: "MODPKG", icon: Package },
              { id: "server" as const, label: "Servidor", icon: ShieldCheck },
              { id: "news" as const, label: `Noticias (${profile.news.length})`, icon: Newspaper },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "bg-card dark:bg-[#222222] text-foreground shadow-sm border border-border dark:border-[#333333]"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-[#FE5000] shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <ScrollArea className="max-h-[60dvh] w-full [&>[data-radix-scroll-area-viewport]>div]:!block custom-scrollbar">
          <div className="p-6 flex flex-col gap-5">
            {activeTab === "branding" && (
              <>
                <div className="flex flex-col gap-2">
                  <FieldLabel>Nombre del servidor</FieldLabel>
                  <Input
                    value={serverName}
                    onChange={(e) => setServerName(e.target.value)}
                    placeholder="ej. REDSOUTH Survival"
                    className="bg-muted/70 border-2 border-border h-10 rounded-xl text-sm"
                  />
                </div>

                {/* Banner */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <FieldLabel>Banner de cabecera</FieldLabel>
                    <input
                      ref={bannerInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e, "bannerUrl", 1600)}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => bannerInputRef.current?.click()}
                      className="h-7 px-2.5 rounded-lg text-[11px] gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      Subir (WebP)
                    </Button>
                  </div>
                  <Input
                    value={profile.bannerUrl || ""}
                    onChange={(e) => setProfile((p) => ({ ...p, bannerUrl: e.target.value }))}
                    placeholder="Pega una URL de imagen o sube un archivo..."
                    className="bg-muted/70 border-2 border-border h-10 rounded-xl text-xs"
                  />
                  {profile.bannerUrl && (
                    <div className="relative h-28 rounded-xl overflow-hidden border border-border bg-black">
                      <img src={profile.bannerUrl} alt="Banner preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setProfile((p) => ({ ...p, bannerUrl: "" }))}
                        className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-black/70 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Logo & Title Image */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <FieldLabel>Logo / Icono</FieldLabel>
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e, "logoUrl", 256)}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => logoInputRef.current?.click()}
                        className="h-7 px-2.5 rounded-lg text-[11px] gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        Subir
                      </Button>
                    </div>
                    <Input
                      value={profile.logoUrl || ""}
                      onChange={(e) => setProfile((p) => ({ ...p, logoUrl: e.target.value }))}
                      placeholder="URL del logo..."
                      className="bg-muted/70 border-2 border-border h-10 rounded-xl text-xs"
                    />
                    {profile.logoUrl && (
                      <div className="flex items-center gap-3 p-2 bg-muted dark:bg-[#141414] rounded-xl border border-border dark:border-[#262626]">
                        <img src={profile.logoUrl} alt="Logo preview" className="w-12 h-12 rounded-xl object-cover border border-border" />
                        <button
                          type="button"
                          onClick={() => setProfile((p) => ({ ...p, logoUrl: "" }))}
                          className="text-xs text-rose-500 hover:underline cursor-pointer"
                        >
                          Quitar logo
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <FieldLabel>Imagen de título (Opcional)</FieldLabel>
                      <input
                        ref={titleImgInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e, "titleImageUrl", 900)}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => titleImgInputRef.current?.click()}
                        className="h-7 px-2.5 rounded-lg text-[11px] gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        Subir
                      </Button>
                    </div>
                    <Input
                      value={profile.titleImageUrl || ""}
                      onChange={(e) => setProfile((p) => ({ ...p, titleImageUrl: e.target.value }))}
                      placeholder="Ej. letras estilo Minecraft (PNG/WebP)..."
                      className="bg-muted/70 border-2 border-border h-10 rounded-xl text-xs"
                    />
                    {profile.titleImageUrl && (
                      <div className="flex items-center justify-between gap-3 p-2 bg-muted dark:bg-[#141414] rounded-xl border border-border dark:border-[#262626]">
                        <img src={profile.titleImageUrl} alt="Title preview" className="h-12 max-w-[180px] object-contain" />
                        <button
                          type="button"
                          onClick={() => setProfile((p) => ({ ...p, titleImageUrl: "" }))}
                          className="text-xs text-rose-500 hover:underline cursor-pointer shrink-0"
                        >
                          Quitar
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div className="flex flex-col gap-2">
                  <FieldLabel>Descripción del servidor</FieldLabel>
                  <textarea
                    rows={4}
                    value={profile.description || ""}
                    onChange={(e) => setProfile((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Cuenta de qué trata tu servidor, eventos, reglas básicas o qué hace especial este modpack..."
                    className="w-full bg-muted/70 border-2 border-border text-foreground text-sm rounded-xl p-3 focus:outline-none focus:border-[#FE5000] resize-none placeholder:text-muted-foreground/70"
                  />
                </div>
              </>
            )}

            {activeTab === "modpkg" && (
              <>
                <div className="flex flex-col gap-2">
                  <FieldLabel>MODPKG Vinculado</FieldLabel>
                  <Select value={linkedPackId} onValueChange={handleLinkedPackChange}>
                    <SelectTrigger className="bg-muted/70 border-2 border-border h-11 rounded-xl text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-2 border-border rounded-xl">
                      <SelectItem value="none">Ninguno (Sin MODPKG vinculado)</SelectItem>
                      {packagesList.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          <span className="font-medium">{p.name}</span>{" "}
                          <span className="text-muted-foreground text-[11px]">
                            (Minecraft {p.mcVersion} - {formatLoaderName(p.loader)})
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground">
                    Puedes cambiar el MODPKG vinculado cuando quieras (por ejemplo, para una nueva temporada) sin perder tu servidor, noticias ni whitelist.
                  </p>
                </div>

                {selectedPack && (
                  <>
                    <div className="flex flex-col gap-2 p-4 rounded-xl border border-border dark:border-[#262626] bg-muted dark:bg-[#141414]">
                      <FieldLabel>Versiones ofrecidas en el launcher</FieldLabel>
                      <p className="text-[11px] text-muted-foreground mb-1">
                        Selecciona qué versiones de <strong className="text-foreground">{selectedPack.name}</strong> se expondrán al launcher.
                      </p>
                      <div className="flex flex-col gap-1.5">
                        {packVersions.map((ver) => {
                          const checked = offeredVersions.includes(ver);
                          return (
                            <label
                              key={ver}
                              className="flex items-center justify-between px-3 py-2 rounded-xl bg-card border border-border cursor-pointer hover:border-[#FE5000]/40 transition-colors"
                            >
                              <div className="flex items-center gap-2.5">
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={() => toggleOfferedVersion(ver)}
                                  className="border-border data-[state=checked]:bg-[#FE5000] data-[state=checked]:border-[#FE5000]"
                                />
                                <span className="font-mono text-xs font-semibold">{ver}</span>
                              </div>
                              {latestVersion === ver && checked && (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FE5000]/15 text-[#FE5000]">
                                  Latest
                                </span>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <FieldLabel>Versión Latest oficial del servidor</FieldLabel>
                      <Select
                        value={latestVersion || "none"}
                        onValueChange={(v) => setLatestVersion(v === "none" ? "" : v)}
                        disabled={offeredVersions.length === 0}
                      >
                        <SelectTrigger className="bg-muted/70 border-2 border-border h-11 rounded-xl text-xs font-mono">
                          <SelectValue placeholder="Selecciona versión latest" />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border-2 border-border rounded-xl">
                          {offeredVersions.length === 0 ? (
                            <SelectItem value="none">Marca al menos una versión ofrecida</SelectItem>
                          ) : (
                            offeredVersions.map((ver) => (
                              <SelectItem key={ver} value={ver} className="font-mono text-xs">
                                {ver}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}
              </>
            )}

            {activeTab === "server" && (
              <>
                <div className="flex flex-col gap-2">
                  <FieldLabel>IP del servidor (Java)</FieldLabel>
                  <div className="flex items-center gap-2">
                    <Input
                      value={profile.ip || ""}
                      onChange={(e) => {
                        setProfile((p) => ({ ...p, ip: e.target.value }));
                        setPingResult(null);
                      }}
                      placeholder="ej. play.redsouth.eu"
                      className="bg-muted/70 border-2 border-border h-11 rounded-xl font-mono text-sm flex-1"
                    />
                    <Button
                      type="button"
                      onClick={handleTestIp}
                      disabled={isTestingIp || !profile.ip?.trim()}
                      variant="outline"
                      className="h-11 px-4 rounded-xl border-2 border-border hover:border-[#FE5000] hover:text-[#FE5000] cursor-pointer"
                    >
                      {isTestingIp ? <Loader2 className="w-4 h-4 animate-spin" /> : "Probar"}
                    </Button>
                  </div>
                  {pingResult && (
                    <div
                      className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                        pingResult.online
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                          : "bg-rose-500/10 border-rose-500/30 text-rose-500"
                      }`}
                    >
                      <span className="font-semibold">
                        {pingResult.online
                          ? `Online · ${pingResult.playersOnline}/${pingResult.playersMax} jugadores`
                          : "Offline o no accesible desde la API pública"}
                      </span>
                      {pingResult.versionName && (
                        <span className="font-mono opacity-80">{pingResult.versionName}</span>
                      )}
                    </div>
                  )}
                </div>

                {/* Visibility */}
                <div className="flex flex-col gap-2">
                  <FieldLabel>Visibilidad</FieldLabel>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {visibilityOptions.map((opt) => {
                      const Icon = opt.icon;
                      const isSelected = profile.visibility === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setProfile((p) => ({ ...p, visibility: opt.id }))}
                          className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                            isSelected
                              ? "bg-[#FE5000]/10 border-[#FE5000] text-foreground"
                              : "bg-muted dark:bg-[#141414] border-border dark:border-[#262626] text-muted-foreground hover:bg-muted/80 dark:hover:bg-[#1E1E1E] hover:text-foreground"
                          }`}
                        >
                          <div className="flex items-center gap-2 font-semibold text-xs">
                            <Icon className={`w-4 h-4 ${isSelected ? "text-[#FE5000]" : ""}`} />
                            <span>{opt.label}</span>
                          </div>
                          <p className="text-[11px] leading-snug opacity-80">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Whitelist */}
                {profile.visibility === "private" && (
                  <div className="flex flex-col gap-2.5 p-4 rounded-xl border border-border dark:border-[#262626] bg-muted dark:bg-[#141414]">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#FE5000]" />
                      <FieldLabel>Whitelist (REDSOUTH Account IDs)</FieldLabel>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Solo los usuarios con su cuenta de REDSOUTH en esta lista podrán ver el servidor e instalarlo.
                    </p>
                    <div className="flex items-center gap-2">
                      <Input
                        value={newWhitelistId}
                        onChange={(e) => setNewWhitelistId(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddWhitelist();
                          }
                        }}
                        placeholder="ej. redsouth-uuid-1234"
                        className="bg-card border-2 border-border h-10 rounded-xl font-mono text-xs flex-1"
                      />
                      <Button
                        type="button"
                        onClick={handleAddWhitelist}
                        disabled={!newWhitelistId.trim()}
                        className="bg-[#FE5000] hover:bg-[#E04700] text-white rounded-xl h-10 px-4 text-xs font-semibold border-0 cursor-pointer"
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Añadir
                      </Button>
                    </div>
                    {profile.whitelistIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {profile.whitelistIds.map((wid) => (
                          <span
                            key={wid}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card border border-border font-mono text-xs"
                          >
                            <span>{wid}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setProfile((prev) => ({
                                  ...prev,
                                  whitelistIds: prev.whitelistIds.filter((item) => item !== wid),
                                }))
                              }
                              className="text-muted-foreground hover:text-rose-500 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Maintenance */}
                <div className="flex flex-col gap-3 p-4 rounded-xl border border-border dark:border-[#262626] bg-muted dark:bg-[#141414]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Wrench className={`w-4 h-4 ${maintenance.enabled ? "text-amber-500" : "text-muted-foreground"}`} />
                      <FieldLabel>Modo Mantenimiento</FieldLabel>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setProfile((prev) => ({
                          ...prev,
                          maintenance: { ...maintenance, enabled: !maintenance.enabled },
                        }))
                      }
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        maintenance.enabled
                          ? "bg-amber-500/15 border-amber-500/40 text-amber-500"
                          : "bg-card border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {maintenance.enabled ? "Activado" : "Desactivado"}
                    </button>
                  </div>

                  {maintenance.enabled && (
                    <div className="flex flex-col gap-3 pt-1">
                      <div className="flex flex-col gap-1.5">
                        <FieldLabel>Mensaje de mantenimiento</FieldLabel>
                        <Input
                          value={maintenance.message || ""}
                          onChange={(e) =>
                            setProfile((prev) => ({
                              ...prev,
                              maintenance: { ...maintenance, message: e.target.value },
                            }))
                          }
                          placeholder="ej. Estamos actualizando el servidor a la nueva temporada..."
                          className="bg-card border-2 border-border h-10 rounded-xl text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1.5">
                          <FieldLabel>Fecha y hora de inicio</FieldLabel>
                          <Input
                            type="datetime-local"
                            value={maintenance.startsAt || ""}
                            onChange={(e) =>
                              setProfile((prev) => ({
                                ...prev,
                                maintenance: { ...maintenance, startsAt: e.target.value },
                              }))
                            }
                            className="bg-card border-2 border-border h-10 rounded-xl text-xs font-mono"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <FieldLabel>Fecha y hora de fin</FieldLabel>
                          <Input
                            type="datetime-local"
                            value={maintenance.endsAt || ""}
                            onChange={(e) =>
                              setProfile((prev) => ({
                                ...prev,
                                maintenance: { ...maintenance, endsAt: e.target.value },
                              }))
                            }
                            className="bg-card border-2 border-border h-10 rounded-xl text-xs font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {activeTab === "news" && (
              <>
                {newsFormMode !== "none" ? (
                  <div className="flex flex-col gap-3.5 p-4 bg-muted dark:bg-[#141414] border border-border dark:border-[#262626] rounded-2xl">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                        {newsFormMode === "create" ? (
                          <Plus className="w-3.5 h-3.5 text-[#FE5000]" />
                        ) : (
                          <Pencil className="w-3.5 h-3.5 text-[#FE5000]" />
                        )}
                        {newsFormMode === "create" ? "Nueva noticia" : "Editar noticia"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setNewsFormMode("none")}
                        className="text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <FieldLabel>Título</FieldLabel>
                      <Input
                        value={newsTitle}
                        onChange={(e) => setNewsTitle(e.target.value)}
                        placeholder="ej. Evento de inauguración este viernes"
                        className="bg-card border-2 border-border h-10 rounded-xl text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <FieldLabel>Imagen (Opcional)</FieldLabel>
                          <input
                            ref={newsImgInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleImageUpload(e, "newsImageUrl", 1200)}
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => newsImgInputRef.current?.click()}
                            className="h-6 px-2 rounded-lg text-[10px] gap-1 cursor-pointer"
                          >
                            <Upload className="w-3 h-3" />
                            Subir
                          </Button>
                        </div>
                        <Input
                          value={newsImageUrl}
                          onChange={(e) => setNewsImageUrl(e.target.value)}
                          placeholder="URL o sube un archivo..."
                          className="bg-card border-2 border-border h-10 rounded-xl text-xs"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <FieldLabel>Versión vinculada (Opcional)</FieldLabel>
                        <Select value={newsLinkedVersion} onValueChange={setNewsLinkedVersion}>
                          <SelectTrigger className="bg-card border-2 border-border h-10 rounded-xl text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-popover border-2 border-border rounded-xl">
                            <SelectItem value="none">Ninguna</SelectItem>
                            {packVersions.map((ver) => (
                              <SelectItem key={ver} value={ver} className="font-mono text-xs">
                                {ver}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <FieldLabel>Contenido (Markdown)</FieldLabel>
                        <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-card border border-border">
                          <button
                            type="button"
                            onClick={() => setNewsEditorView("write")}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer transition-colors ${
                              newsEditorView === "write"
                                ? "bg-[#FE5000]/15 text-[#FE5000]"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            Escribir
                          </button>
                          <button
                            type="button"
                            onClick={() => setNewsEditorView("preview")}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer transition-colors inline-flex items-center gap-1 ${
                              newsEditorView === "preview"
                                ? "bg-[#FE5000]/15 text-[#FE5000]"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <Eye className="w-3 h-3" />
                            Vista previa
                          </button>
                        </div>
                      </div>

                      {newsEditorView === "write" ? (
                        <textarea
                          rows={6}
                          value={newsContent}
                          onChange={(e) => setNewsContent(e.target.value)}
                          placeholder={"## Novedades\n\n- Nuevo mod añadido\n- Corrección de bugs\n\n**¡Nos vemos dentro!**"}
                          className="w-full bg-card border-2 border-border text-foreground font-mono text-xs rounded-xl p-3 focus:outline-none focus:border-[#FE5000] resize-none"
                        />
                      ) : (
                        <div className="min-h-[140px] max-h-60 overflow-y-auto bg-card border-2 border-border rounded-xl p-3 custom-scrollbar">
                          {newsContent.trim() ? (
                            <MarkdownContent content={newsContent} />
                          ) : (
                            <p className="text-xs text-muted-foreground italic">Nada que previsualizar aún.</p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setNewsPinned((p) => !p)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                          newsPinned
                            ? "bg-[#FE5000]/15 border-[#FE5000]/50 text-[#FE5000]"
                            : "bg-card border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                        {newsPinned ? "Fijada" : "Fijar noticia"}
                      </button>

                      <Button
                        type="button"
                        onClick={handleSaveNewsItem}
                        disabled={!newsTitle.trim() || !newsContent.trim()}
                        className="bg-[#FE5000] hover:bg-[#E04700] text-white rounded-xl h-9 px-4 text-xs font-semibold gap-1.5 border-0 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        Guardar noticia
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <FieldLabel>Noticias y anuncios ({profile.news.length})</FieldLabel>
                      <Button
                        type="button"
                        size="sm"
                        onClick={openCreateNews}
                        className="bg-[#FE5000] hover:bg-[#E04700] text-white rounded-xl h-8 px-3 text-xs font-semibold gap-1.5 border-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Nueva noticia
                      </Button>
                    </div>

                    {profile.news.length === 0 ? (
                      <div className="p-8 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
                        Aún no hay noticias publicadas para este servidor.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {profile.news.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-border dark:border-[#262626] bg-muted dark:bg-[#141414]"
                          >
                            <div className="flex flex-col gap-1 min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                {item.pinned && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FE5000]/15 text-[#FE5000]">
                                    <Pin className="w-2.5 h-2.5" />
                                    Fijada
                                  </span>
                                )}
                                {item.linkedVersion && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-card border border-border text-muted-foreground">
                                    <Tag className="w-2.5 h-2.5 text-[#FE5000]" />
                                    {item.linkedVersion}
                                  </span>
                                )}
                                <span className="font-semibold text-sm text-foreground truncate">
                                  {item.title}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {item.content}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <ActionButton
                                type="button"
                                size="sm"
                                color="zinc"
                                tooltip="Editar noticia"
                                onClick={() => openEditNews(item)}
                                icon={<Pencil className="w-3.5 h-3.5" />}
                              />
                              <ActionButton
                                type="button"
                                size="sm"
                                color="red"
                                tooltip="Eliminar noticia"
                                onClick={() =>
                                  setProfile((prev) => ({
                                    ...prev,
                                    news: prev.news.filter((n) => n.id !== item.id),
                                  }))
                                }
                                icon={<Trash2 className="w-3.5 h-3.5" />}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </ScrollArea>

        <DialogFooter className="p-4 px-6 border-t border-border bg-card flex sm:justify-end items-center gap-3 shrink-0">
          <Button
            type="button"
            onClick={handleSave}
            className="bg-[#FE5000] text-white hover:bg-[#E04700] rounded-xl px-6 h-10 text-xs font-semibold border-0 cursor-pointer"
          >
            Guardar cambios
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
