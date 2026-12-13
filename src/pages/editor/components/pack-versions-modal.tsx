import { DeleteConfirmDialog } from "@/components/common/delete-confirm-dialog";
import { ActionButton } from "@/components/common/action-button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Plus,
  Check,
  X,
  FilePlus,
  Copy,
  Trash2,
  Tag,
  Pencil,
  CheckCircle2,
  FileText,
  Eye,
  EyeOff,
} from "lucide-react";
import { useState, useEffect, ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { usePack } from "@/context/pack-context";
import { getPackData, PackExclusiveData } from "@/lib/storage/package-storage";
import { bumpSemver, RELEASE_CHANNEL_STYLES, normalizeReleaseChannel, formatLoaderName } from "@/lib/versions";
import { PackSettings, ReleaseChannel } from "@/types";

export interface PackVersionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCreateMode?: boolean;
  pack?: PackSettings;
}

const sanitizeVersionTag = (str: string): string => {
  return str
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9.+-]/g, "");
};

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{children}</label>;
}

export default function PackVersionsModal({
  isOpen,
  onClose,
  initialCreateMode = false,
  pack,
}: PackVersionsModalProps) {
  const { t } = useTranslation();
  const {
    packSettings,
    packagesList,
    updatePackSettings,
    createNewVersion,
    updateVersionMeta,
    deleteVersion,
    getMinecraftVersions,
    getLoaders,
  } = usePack();

  const livePack = pack
    ? (packagesList.find((p) => p.id === pack.id) || pack)
    : packSettings;

  const [versionFormMode, setVersionFormMode] = useState<"none" | "create" | "edit">("none");
  const [editingVersionId, setEditingVersionId] = useState<string | null>(null);
  const [verTag, setVerTag] = useState<string>("");
  const [verTitle, setVerTitle] = useState<string>("");
  const [verChannel, setVerChannel] = useState<ReleaseChannel>("release");
  const [verListed, setVerListed] = useState<boolean>(true);
  const [verMc, setVerMc] = useState<string>("26.3");
  const [verLoader, setVerLoader] = useState<string>("fabric");
  const [verChangelog, setVerChangelog] = useState<string>("");
  const [copySourceVersion, setCopySourceVersion] = useState<string>("empty");
  const [versionError, setVersionError] = useState<string | null>(null);

  const [packStorageSnapshot, setPackStorageSnapshot] = useState<PackExclusiveData | null>(null);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState<boolean>(false);
  const [versionToDelete, setVersionToDelete] = useState<string | null>(null);

  const mcVersionsList = getMinecraftVersions(false);
  const loadersList = getLoaders(false);

  const refreshStorageSnapshot = (packId?: string) => {
    if (!packId) {
      setPackStorageSnapshot(null);
      return;
    }
    setPackStorageSnapshot(getPackData(packId));
  };

  const openCreateVersionForm = (copyFrom?: string, snapshotOverride?: PackExclusiveData | null) => {
    const snap = snapshotOverride ?? packStorageSnapshot;
    const baseVer = copyFrom && copyFrom !== "empty" ? copyFrom : livePack.currentVersion;
    const rel = snap?.releases?.[baseVer];
    setVersionFormMode("create");
    setEditingVersionId(null);
    setVerTag(bumpSemver(baseVer, "patch"));
    setVerTitle("");
    setVerChannel("release");
    setVerListed(true);
    setVerMc(rel?.minecraft || livePack.mcVersion);
    setVerLoader(rel?.loader?.type || livePack.loader);
    setVerChangelog("");
    setCopySourceVersion(copyFrom || livePack.currentVersion || "empty");
    setVersionError(null);
  };

  const openEditVersionForm = (verId: string) => {
    const rel = packStorageSnapshot?.releases?.[verId];
    setVersionFormMode("edit");
    setEditingVersionId(verId);
    setVerTag(verId);
    setVerTitle(rel?.title || "");
    setVerChannel(normalizeReleaseChannel(rel?.releaseType));
    setVerListed(rel?.listed !== false);
    setVerMc(rel?.minecraft || livePack.mcVersion);
    setVerLoader(rel?.loader?.type || livePack.loader);
    setVerChangelog(rel?.changelog || "");
    setVersionError(null);
  };

  useEffect(() => {
    if (isOpen && livePack?.id) {
      const snapshot = getPackData(livePack.id);
      setPackStorageSnapshot(snapshot);
      setVersionError(null);
      if (initialCreateMode) {
        openCreateVersionForm(livePack.currentVersion, snapshot);
      } else {
        setVersionFormMode("none");
        setEditingVersionId(null);
      }
    }
  }, [isOpen, initialCreateMode, livePack?.id]);

  const handleActivateVersion = (newVer: string) => {
    if (!livePack?.id || newVer === livePack.currentVersion) return;
    const rel = packStorageSnapshot?.releases?.[newVer];
    updatePackSettings(
      {
        currentVersion: newVer,
        ...(rel?.minecraft ? { mcVersion: rel.minecraft } : {}),
        ...(rel?.loader?.type ? { loader: rel.loader.type } : {}),
      },
      livePack.id
    );
  };

  const handleSaveVersionForm = () => {
    const cleanTag = sanitizeVersionTag(verTag);
    if (!cleanTag) return;

    if (versionFormMode === "create") {
      if (livePack.versions.includes(cleanTag)) {
        setVersionError(t("packSettings.duplicateVersionError"));
        return;
      }
      const created = createNewVersion(
        cleanTag,
        {
          copyFromVersion: copySourceVersion,
          mcVersion: verMc,
          loader: verLoader,
          releaseType: verChannel,
          listed: verListed,
          title: verTitle,
          changelog: verChangelog,
        },
        livePack.id
      );
      if (!created) {
        setVersionError(t("packSettings.duplicateVersionError"));
        return;
      }
    } else if (versionFormMode === "edit" && editingVersionId) {
      const isRenaming = cleanTag !== editingVersionId;
      if (isRenaming && livePack.versions.includes(cleanTag)) {
        setVersionError(t("packSettings.duplicateVersionError"));
        return;
      }
      const updated = updateVersionMeta(
        editingVersionId,
        {
          newVersionId: cleanTag,
          title: verTitle,
          releaseType: verChannel,
          listed: verListed,
          changelog: verChangelog,
          mcVersion: verMc,
          loader: verLoader,
        },
        livePack.id
      );
      if (!updated) {
        setVersionError(t("packSettings.duplicateVersionError"));
        return;
      }
    }

    setVersionFormMode("none");
    setEditingVersionId(null);
    setVersionError(null);
    refreshStorageSnapshot(livePack.id);
  };

  const handleConfirmDelete = () => {
    if (versionToDelete) {
      deleteVersion(versionToDelete, livePack.id);
      if (editingVersionId === versionToDelete) {
        setVersionFormMode("none");
        setEditingVersionId(null);
      }
      refreshStorageSnapshot(livePack.id);
    }
    setIsConfirmDeleteOpen(false);
    setVersionToDelete(null);
  };

  const versionsList = [...(livePack.versions || [livePack.currentVersion])].reverse();

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent
          hideClose
          className="sm:max-w-2xl bg-card border border-border p-0 gap-0 overflow-hidden shadow-2xl rounded-2xl text-foreground"
        >
          <DialogHeader className="p-5 px-6 border-b border-border flex flex-row items-center justify-between space-y-0 shrink-0">
            <div className="flex items-center gap-4 min-w-0">
              <Tag className="w-7 h-7 text-[#FE5000] shrink-0" />
              <div className="flex flex-col text-left justify-center min-w-0">
                <DialogTitle className="text-foreground text-lg font-bold leading-tight">
                  {t("packSettings.versionsHeader")}
                </DialogTitle>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">
                  {livePack.name} · {livePack.versions.length} {t("packSettings.tabVersions").toLowerCase()}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              title={t("common.close")}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </DialogHeader>

          <div className="p-6 flex flex-col gap-4 min-h-0">
            {versionFormMode !== "none" ? (
              <div className="flex flex-col gap-3.5 p-4 bg-muted dark:bg-[#141414] border border-border dark:border-[#262626] rounded-2xl max-h-[70dvh] overflow-y-auto custom-scrollbar">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                      {versionFormMode === "create" ? (
                        <Plus className="w-3.5 h-3.5 text-[#FE5000]" />
                      ) : (
                        <Pencil className="w-3.5 h-3.5 text-[#FE5000]" />
                      )}
                      {versionFormMode === "create"
                        ? t("packSettings.createNewVersion")
                        : t("packSettings.editVersionTitle", { version: editingVersionId })}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setVersionFormMode("none");
                        setEditingVersionId(null);
                        setVersionError(null);
                      }}
                      className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Version Tag + SemVer Bump + Release Channel */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <FieldLabel>{t("packSettings.versionTagLabel")}</FieldLabel>
                        {versionFormMode === "create" && (
                          <div className="flex items-center gap-1">
                            {(["patch", "minor", "major"] as const).map((part) => (
                              <button
                                key={part}
                                type="button"
                                onClick={() => {
                                  setVerTag(bumpSemver(livePack.currentVersion, part));
                                  setVersionError(null);
                                }}
                                className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-card border border-border dark:border-[#262626] text-muted-foreground hover:text-[#FE5000] hover:border-[#FE5000]/50 transition-colors cursor-pointer capitalize"
                              >
                                +{part}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <Input
                        autoFocus
                        value={verTag}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => {
                          setVerTag(sanitizeVersionTag(e.target.value));
                          setVersionError(null);
                        }}
                        placeholder={t("packSettings.versionPlaceholder")}
                        className="bg-card border-2 border-border text-foreground font-mono text-sm h-10 rounded-xl focus-visible:border-[#FE5000]"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <FieldLabel>{t("packSettings.channelLabel")}</FieldLabel>
                      <div className="grid grid-cols-3 gap-1 p-1 bg-card border-2 border-border rounded-xl h-10">
                        {(["release", "beta", "alpha"] as ReleaseChannel[]).map((ch) => {
                          const style = RELEASE_CHANNEL_STYLES[ch];
                          const isSelected = verChannel === ch;
                          return (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => setVerChannel(ch)}
                              className={`rounded-lg text-[11px] font-semibold flex items-center justify-center transition-all cursor-pointer ${
                                isSelected
                                  ? `${style.badgeClass} border`
                                  : "text-muted-foreground hover:text-foreground hover:bg-muted/80 dark:hover:bg-[#1E1E1E]"
                              }`}
                            >
                              <span>{t(style.labelKey)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {versionError && (
                    <p className="text-xs text-rose-500 font-medium">{versionError}</p>
                  )}

                  <div className={`grid gap-3 ${versionFormMode === "create" ? "grid-cols-2" : "grid-cols-1"}`}>
                    <div className="flex flex-col gap-1.5">
                      <FieldLabel>{t("packSettings.versionTitleLabel")}</FieldLabel>
                      <Input
                        value={verTitle}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setVerTitle(e.target.value)}
                        placeholder={t("packSettings.versionTitlePlaceholder")}
                        className="bg-card border-2 border-border text-foreground h-10 rounded-xl focus-visible:border-[#FE5000]"
                      />
                    </div>

                    {versionFormMode === "create" && (
                      <div className="flex flex-col gap-1.5">
                        <FieldLabel>{t("packSettings.initialContentLabel")}</FieldLabel>
                        <Select value={copySourceVersion} onValueChange={setCopySourceVersion}>
                          <SelectTrigger className="bg-card border-2 border-border text-foreground h-10 rounded-xl">
                            <SelectValue placeholder={t("packSettings.selectSource")} />
                          </SelectTrigger>
                          <SelectContent className="bg-popover border-2 border-border text-popover-foreground rounded-xl">
                            <SelectItem value="empty" className="focus:bg-muted focus:text-[#FE5000]">
                              <div className="flex items-center gap-2">
                                <FilePlus className="w-3.5 h-3.5 text-muted-foreground" />
                                <span>{t("packSettings.emptyFreshStart")}</span>
                              </div>
                            </SelectItem>
                            {livePack.versions.map((ver) => (
                              <SelectItem key={ver} value={ver} className="focus:bg-muted focus:text-[#FE5000]">
                                <div className="flex items-center gap-2">
                                  <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                                  <span>{t("packSettings.copyFrom", { version: ver })}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <FieldLabel>{t("packSettings.minecraftLabel")}</FieldLabel>
                      <Select value={verMc} onValueChange={setVerMc}>
                        <SelectTrigger className="bg-card border-2 border-border text-foreground h-10 rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border-2 border-border text-popover-foreground rounded-xl max-h-52 overflow-y-auto custom-scrollbar">
                          {mcVersionsList.map((v) => (
                            <SelectItem key={v} value={v} className="focus:bg-muted focus:text-[#FE5000]">
                              {v}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <FieldLabel>{t("packSettings.loaderLabel")}</FieldLabel>
                      <Select value={verLoader} onValueChange={setVerLoader}>
                        <SelectTrigger className="bg-card border-2 border-border text-foreground h-10 rounded-xl">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border-2 border-border text-popover-foreground rounded-xl max-h-52 overflow-y-auto custom-scrollbar">
                          {loadersList.map((l) => (
                            <SelectItem key={l.id} value={l.id} className="focus:bg-muted focus:text-[#FE5000]">
                              {l.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <FieldLabel>Visibilidad de la versión</FieldLabel>
                    <div className="grid grid-cols-2 gap-1 p-1 bg-card border-2 border-border rounded-xl h-10">
                      <button
                        type="button"
                        onClick={() => setVerListed(true)}
                        className={`rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          verListed
                            ? "bg-[#FE5000]/15 text-[#FE5000] border border-[#FE5000]/40"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/80 dark:hover:bg-[#1E1E1E]"
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Listada (Pública)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setVerListed(false)}
                        className={`rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          !verListed
                            ? "bg-amber-500/15 text-amber-500 border border-amber-500/40"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/80 dark:hover:bg-[#1E1E1E]"
                        }`}
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>No listada (Admins / Mods)</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <FieldLabel>{t("packSettings.changelogLabel")}</FieldLabel>
                    <textarea
                      rows={3}
                      value={verChangelog}
                      onChange={(e) => setVerChangelog(e.target.value)}
                      placeholder={t("packSettings.changelogPlaceholder")}
                      className="w-full bg-card border-2 border-border text-foreground text-xs rounded-xl p-2.5 focus:outline-none focus:border-[#FE5000] resize-none placeholder:text-muted-foreground/70"
                    />
                  </div>

                  <Button
                    type="button"
                    onClick={handleSaveVersionForm}
                    disabled={!sanitizeVersionTag(verTag)}
                    className="w-full bg-[#FE5000] hover:bg-[#E04700] text-white rounded-xl h-10 font-semibold gap-2 border-0 cursor-pointer"
                  >
                    <Check className="w-4 h-4 text-white" />
                    {versionFormMode === "create"
                      ? t("packSettings.createVersionBtn", { version: sanitizeVersionTag(verTag) || t("packSettings.versionFallback") })
                      : t("packSettings.saveVersionBtn")}
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      {t("packSettings.tabVersions")} ({versionsList.length})
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openCreateVersionForm(livePack.currentVersion)}
                      className="bg-[#FE5000] hover:bg-[#E04700] text-white rounded-xl h-8 px-3 text-xs font-semibold gap-1.5 border-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {t("packSettings.createNewVersion")}
                    </Button>
                  </div>

                  <ScrollArea className="max-h-[380px] w-full [&>[data-radix-scroll-area-viewport]>div]:!block custom-scrollbar">
                    <div className="flex flex-col gap-2 w-full">
                      {versionsList.map((ver) => {
                        const rel = packStorageSnapshot?.releases?.[ver];
                        const isActive = ver === livePack.currentVersion;
                        const channel = normalizeReleaseChannel(rel?.releaseType);
                        const style = RELEASE_CHANNEL_STYLES[channel];
                        const itemsCount = rel?.installedContent?.length ?? 0;
                        const filesCount = rel?.customFiles?.length ?? 0;
                        const relMc = rel?.minecraft || livePack.mcVersion;
                        const relLoader = rel?.loader?.type || livePack.loader;

                        return (
                          <div
                            key={ver}
                            className={`group w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border transition-all ${
                              isActive
                                ? "bg-[#FE5000]/5 border-[#FE5000]/40"
                                : "bg-muted dark:bg-[#141414] border-border dark:border-[#262626] hover:bg-muted/80 dark:hover:bg-[#1E1E1E]"
                            }`}
                          >
                            <div className="flex flex-col gap-1 min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono font-bold text-sm text-foreground">
                                  {ver}
                                </span>
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${style.badgeClass}`}
                                >
                                  {t(style.labelKey)}
                                </span>
                                {rel?.listed === false && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                                    <EyeOff className="w-3 h-3" />
                                    No listada
                                  </span>
                                )}
                                {isActive && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FE5000]/15 text-[#FE5000]">
                                    <CheckCircle2 className="w-3 h-3" />
                                    {t("packSettings.editingBadge")}
                                  </span>
                                )}
                                {rel?.title && (
                                  <span className="text-xs font-medium text-foreground/90 truncate">
                                    {rel.title}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 text-[11px] text-muted-foreground flex-wrap">
                                <span className="font-mono">Minecraft {relMc}</span>
                                <span>•</span>
                                <span>{formatLoaderName(relLoader)}</span>
                                <span>•</span>
                                <span>{t("packSettings.itemsCountShort", { count: itemsCount })}</span>
                                {filesCount > 0 && (
                                  <>
                                    <span>•</span>
                                    <span>{t("packSettings.filesCountShort", { count: filesCount })}</span>
                                  </>
                                )}
                              </div>

                              {rel?.changelog && (
                                <p className="text-[11px] text-muted-foreground/80 line-clamp-1 flex items-center gap-1 mt-0.5">
                                  <FileText className="w-3 h-3 shrink-0 text-muted-foreground/60" />
                                  <span className="truncate">{rel.changelog}</span>
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {!isActive && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleActivateVersion(ver)}
                                  className="h-8 px-2.5 rounded-lg text-xs border-border hover:border-[#FE5000] hover:text-[#FE5000] cursor-pointer"
                                >
                                  {t("packSettings.activateVersion")}
                                </Button>
                              )}
                              <ActionButton
                                type="button"
                                size="sm"
                                color="zinc"
                                tooltip={t("packSettings.editVersionTitle", { version: ver })}
                                onClick={() => openEditVersionForm(ver)}
                                icon={<Pencil className="w-3.5 h-3.5" />}
                              />
                              <ActionButton
                                type="button"
                                size="sm"
                                color="zinc"
                                tooltip={t("packSettings.duplicateVersion")}
                                onClick={() => openCreateVersionForm(ver)}
                                icon={<Copy className="w-3.5 h-3.5" />}
                              />
                              {livePack.versions.length > 1 && (
                                <ActionButton
                                  type="button"
                                  size="sm"
                                  color="red"
                                  tooltip={t("packSettings.deleteVersionTooltip", { version: ver })}
                                  onClick={() => {
                                    setVersionToDelete(ver);
                                    setIsConfirmDeleteOpen(true);
                                  }}
                                  icon={<Trash2 className="w-3.5 h-3.5" />}
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </div>
              )}
          </div>
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog
        isOpen={isConfirmDeleteOpen}
        onClose={() => setIsConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title={t("packSettings.deleteVersionModalTitle")}
        itemName={t("packSettings.deleteVersionItem", { version: versionToDelete })}
      />
    </>
  );
}
