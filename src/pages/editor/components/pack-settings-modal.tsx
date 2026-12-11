import { DeleteConfirmDialog } from "@/components/common/delete-confirm-dialog";
import { ActionButton } from "@/components/common/action-button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { X, Trash2, Settings, Package, Tag } from "lucide-react";
import { useState, useEffect, useRef, ChangeEvent, KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { usePack } from "@/context/pack-context";
import { getPackData } from "@/lib/storage/package-storage";
import { RELEASE_CHANNEL_STYLES, normalizeReleaseChannel } from "@/lib/versions";
import { PackSettingsModalProps, FieldLabelProps } from "@/types";

function FieldLabel({ children }: FieldLabelProps) {
  return <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{children}</label>;
}

const sanitizeSlug = (str: string): string => {
  return str
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9.-]/g, "");
};

const sanitizeVersionTag = (str: string): string => {
  return str
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9.+-]/g, "");
};

export interface ExtendedPackSettingsModalProps extends PackSettingsModalProps {
  onOpenVersionsModal?: () => void;
}

export default function PackSettingsModal({
  isOpen,
  onClose,
  onCancel,
  focusField,
  isCreateMode: propIsCreateMode = false,
  pack,
  onOpenVersionsModal,
}: ExtendedPackSettingsModalProps) {
  const { t } = useTranslation();
  const {
    packSettings,
    packagesList,
    createPack,
    deletePack,
    updatePackSettings,
    getMinecraftVersions,
    getLoaders,
  } = usePack();
  const navigate = useNavigate();

  const isClosingRef = useRef<boolean>(false);

  const handleCloseModal = () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    if (onCancel) {
      onCancel();
    } else {
      onClose();
      if (packagesList.length === 0) {
        navigate("/");
      }
    }
  };

  const nameInputRef = useRef<HTMLInputElement>(null);
  const versionTriggerRef = useRef<HTMLButtonElement>(null);
  const mcVersionTriggerRef = useRef<HTMLButtonElement>(null);
  const loaderTriggerRef = useRef<HTMLButtonElement>(null);

  const isFirstPack = packagesList.length === 0;
  const isCreateMode = propIsCreateMode || isFirstPack;

  const livePack = !isCreateMode && pack
    ? (packagesList.find((p) => p.id === pack.id) || pack)
    : packSettings;

  const [name, setName] = useState<string>("MODPKG");
  const [id, setId] = useState<string>("");
  const [isIdCustomized, setIsIdCustomized] = useState<boolean>(false);
  const [mcVersion, setMcVersion] = useState<string>("26.3");
  const [loader, setLoader] = useState<string>("fabric");
  const [currentVersion, setCurrentVersion] = useState<string>("v1.0.0");

  const [showAllMcVersions, setShowAllMcVersions] = useState<boolean>(false);
  const [showAllLoaders, setShowAllLoaders] = useState<boolean>(false);
  const [isConfirmDeletePackOpen, setIsConfirmDeletePackOpen] = useState<boolean>(false);

  const mcVersionsList = getMinecraftVersions(showAllMcVersions);
  const loadersList = getLoaders(showAllLoaders);

  const packData = !isCreateMode && livePack?.id ? getPackData(livePack.id) : null;

  useEffect(() => {
    if (isOpen) {
      isClosingRef.current = false;
      if (isCreateMode) {
        const availableMc = getMinecraftVersions(false);
        const randomSuffix = Math.random().toString(36).substring(2, 7);
        setName("MODPKG");
        setId(`modpkg-${randomSuffix}`);
        setIsIdCustomized(false);
        setMcVersion(availableMc[0] || "26.3");
        setLoader("fabric");
        setCurrentVersion("v1.0.0");
      } else {
        setName(livePack.name);
        setId(livePack.id);
        setIsIdCustomized(false);
        setMcVersion(livePack.mcVersion);
        setLoader(livePack.loader);
        setCurrentVersion(livePack.currentVersion);
      }

      setTimeout(() => {
        if (focusField === "name" && nameInputRef.current) {
          nameInputRef.current.focus();
          nameInputRef.current.select();
        } else if (focusField === "version" && versionTriggerRef.current) {
          versionTriggerRef.current.focus();
          versionTriggerRef.current.click();
        } else if (focusField === "mcVersion" && mcVersionTriggerRef.current) {
          mcVersionTriggerRef.current.focus();
          mcVersionTriggerRef.current.click();
        } else if (focusField === "loader" && loaderTriggerRef.current) {
          loaderTriggerRef.current.focus();
          loaderTriggerRef.current.click();
        }
      }, 150);
    }
  }, [isOpen, focusField, isCreateMode, livePack.id]);

  const handleSave = () => {
    if (!name.trim()) return;
    const cleanId = id.trim() || livePack.id;
    if (isCreateMode) {
      createPack({
        id: cleanId,
        slug: cleanId,
        name: name.trim(),
        mcVersion,
        loader,
        version: sanitizeVersionTag(currentVersion) || "v1.0.0",
        description: "Mi modpack personalizado creado con MODPKG",
      });
    } else {
      updatePackSettings(
        {
          name: name.trim() || livePack.name,
          id: cleanId,
          slug: cleanId,
          mcVersion,
          loader,
          currentVersion,
        },
        livePack.id
      );
    }
    onClose();
  };

  const handleVersionChange = (newVer: string) => {
    setCurrentVersion(newVer);
    if (!isCreateMode && livePack.id) {
      const data = getPackData(livePack.id);
      if (data?.releases?.[newVer]) {
        const rel = data.releases[newVer];
        if (rel.minecraft) setMcVersion(rel.minecraft);
        if (rel.loader?.type) setLoader(rel.loader.type);
      }
    }
  };

  const handleNameChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    if (!isIdCustomized) {
      const slug = sanitizeSlug(val);
      setId(slug || "modpkg");
    }
  };

  const handleIdChange = (e: ChangeEvent<HTMLInputElement>) => {
    const cleaned = sanitizeSlug(e.target.value);
    setId(cleaned);
    setIsIdCustomized(true);
  };

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!open) handleCloseModal();
        }}
      >
        <DialogContent
          hideClose
          className="sm:max-w-xl bg-card border border-border p-0 gap-0 overflow-hidden shadow-2xl rounded-2xl"
        >
          <DialogHeader className="p-5 px-6 border-b border-border flex flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-4">
              {isCreateMode ? (
                <Package className="w-8 h-8 text-[#FE5000] shrink-0" />
              ) : (
                <Settings className="w-8 h-8 text-[#FE5000] shrink-0" />
              )}
              <div className="flex flex-col text-left justify-center">
                <DialogTitle className="text-foreground text-lg font-bold leading-tight">
                  {isCreateMode ? t("packSettings.createTitle") : t("packSettings.settingsTitle")}
                </DialogTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isCreateMode ? t("packSettings.createSubtitle") : t("packSettings.settingsSubtitle")}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCloseModal}
              title={t("common.close")}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </DialogHeader>

          <div className="p-6 flex flex-col gap-5">
            {/* Name & ID */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <FieldLabel>{t("packSettings.nameLabel")}</FieldLabel>
                <Input
                  ref={nameInputRef}
                  value={name}
                  onChange={handleNameChange}
                  onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSave();
                    }
                  }}
                  placeholder={t("packSettings.namePlaceholder")}
                  className="bg-muted/70 border-2 border-border text-foreground h-11 rounded-xl focus-visible:border-[#FE5000]"
                />
              </div>

              <div className="flex flex-col gap-2">
                <FieldLabel>{t("packSettings.idLabel")}</FieldLabel>
                <Input
                  value={id}
                  onChange={handleIdChange}
                  onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSave();
                    }
                  }}
                  placeholder={t("packSettings.idPlaceholder")}
                  className="bg-muted/70 border-2 border-border text-foreground font-mono text-xs h-11 rounded-xl focus-visible:border-[#FE5000]"
                />
              </div>
            </div>

            {/* Active Version */}
            <div className="flex flex-col gap-2">
              <FieldLabel>{t("packSettings.versionLabel")}</FieldLabel>
              {isCreateMode ? (
                <Input
                  value={currentVersion}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setCurrentVersion(sanitizeVersionTag(e.target.value))
                  }
                  placeholder={t("packSettings.versionPlaceholder")}
                  className="bg-muted/70 border-2 border-border text-foreground font-mono text-sm h-11 rounded-xl focus-visible:border-[#FE5000]"
                />
              ) : (
                <div className="flex items-center gap-2">
                  <Select value={currentVersion} onValueChange={handleVersionChange}>
                    <SelectTrigger
                      ref={versionTriggerRef}
                      className="bg-muted/70 border-2 border-border text-foreground focus:ring-0 focus:border-[#FE5000] h-11 rounded-xl flex-1"
                    >
                      <SelectValue placeholder={t("packSettings.selectVersion")} />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-2 border-border text-popover-foreground rounded-xl">
                      {livePack.versions.map((ver) => {
                        const rel = packData?.releases?.[ver];
                        const channel = normalizeReleaseChannel(rel?.releaseType);
                        const style = RELEASE_CHANNEL_STYLES[channel];
                        return (
                          <SelectItem key={ver} value={ver} className="focus:bg-muted focus:text-[#FE5000]">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-medium">{ver}</span>
                              <span className={`px-1.5 py-0 rounded-full text-[10px] font-semibold border ${style.badgeClass}`}>
                                {t(style.labelKey)}
                              </span>
                              {rel?.title && (
                                <span className="text-xs text-muted-foreground truncate max-w-[160px]">
                                  — {rel.title}
                                </span>
                              )}
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  {onOpenVersionsModal && (
                    <ActionButton
                      type="button"
                      size="lg"
                      color="orange"
                      tooltip={t("packSettings.versionsHeader")}
                      onClick={() => {
                        onClose();
                        onOpenVersionsModal();
                      }}
                      icon={<Tag className="w-5 h-5" />}
                    />
                  )}
                </div>
              )}
            </div>

            {/* Minecraft & Loader */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <FieldLabel>{t("packSettings.minecraftLabel")}</FieldLabel>
                <Select value={mcVersion} onValueChange={setMcVersion}>
                  <SelectTrigger
                    ref={mcVersionTriggerRef}
                    className="bg-muted/70 border-2 border-border text-foreground focus:ring-0 focus:border-[#FE5000] h-11 rounded-xl"
                  >
                    <SelectValue placeholder={t("packSettings.selectMcPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-2 border-border text-popover-foreground rounded-xl max-h-60 overflow-y-auto custom-scrollbar">
                    {mcVersionsList.map((v) => (
                      <SelectItem key={v} value={v} className="focus:bg-muted focus:text-[#FE5000]">
                        {v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-2 mt-0.5">
                  <Checkbox
                    id="show-all-mc"
                    checked={showAllMcVersions}
                    onCheckedChange={(checked: boolean | "indeterminate") => setShowAllMcVersions(!!checked)}
                    className="border-border data-[state=checked]:bg-[#FE5000] data-[state=checked]:border-[#FE5000]"
                  />
                  <label htmlFor="show-all-mc" className="text-[11px] text-muted-foreground cursor-pointer select-none">
                    {t("packSettings.showAllMc")}
                  </label>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <FieldLabel>{t("packSettings.loaderLabel")}</FieldLabel>
                <Select value={loader} onValueChange={setLoader}>
                  <SelectTrigger
                    ref={loaderTriggerRef}
                    className="bg-muted/70 border-2 border-border text-foreground focus:ring-0 focus:border-[#FE5000] h-11 rounded-xl"
                  >
                    <SelectValue placeholder={t("packSettings.selectLoaderPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-2 border-border text-popover-foreground rounded-xl max-h-60 overflow-y-auto custom-scrollbar">
                    {loadersList.map((l) => (
                      <SelectItem key={l.id} value={l.id} className="focus:bg-muted focus:text-[#FE5000]">
                        {l.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-2 mt-0.5">
                  <Checkbox
                    id="show-all-loaders"
                    checked={showAllLoaders}
                    onCheckedChange={(checked: boolean | "indeterminate") => setShowAllLoaders(!!checked)}
                    className="border-border data-[state=checked]:bg-[#FE5000] data-[state=checked]:border-[#FE5000]"
                  />
                  <label htmlFor="show-all-loaders" className="text-[11px] text-muted-foreground cursor-pointer select-none">
                    {t("packSettings.showAllLoaders")}
                  </label>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="p-4 px-6 border-t border-border bg-card flex sm:justify-between items-center gap-3">
            {!isFirstPack && !isCreateMode ? (
              <ActionButton
                type="button"
                size="lg"
                color="red"
                icon={<Trash2 className="w-4 h-4" />}
                label={t("packSettings.deletePackageBtn")}
                tooltip={t("packSettings.deletePackageBtn")}
                onClick={() => setIsConfirmDeletePackOpen(true)}
              />
            ) : (
              <div />
            )}

            <Button
              onClick={handleSave}
              disabled={!name.trim()}
              className="bg-[#FE5000] text-white hover:bg-[#E04700] rounded-xl px-6 h-11 font-semibold outline outline-2 outline-transparent hover:outline-[#FE5000]/50 hover:outline-offset-2 active:scale-95 transition-all disabled:opacity-40 cursor-pointer"
            >
              {isCreateMode ? t("packSettings.createModpkgBtn") : t("packSettings.saveChangesBtn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog
        isOpen={isConfirmDeletePackOpen}
        onClose={() => setIsConfirmDeletePackOpen(false)}
        onConfirm={() => {
          setIsConfirmDeletePackOpen(false);
          deletePack(livePack.id);
          onClose();
        }}
        title={t("packSettings.deletePackageModalTitle")}
        itemName={livePack.name}
        description={t("packSettings.deletePackageModalDesc", { name: livePack.name, id: livePack.id })}
      />
    </>
  );
}
