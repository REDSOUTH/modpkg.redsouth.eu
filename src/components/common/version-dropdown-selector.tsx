import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { createPortal } from "react-dom";
import { Check, Plus, ChevronDown, Tag, Settings2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { motion, AnimatePresence } from "framer-motion";
import { usePack } from "@/context/pack-context";
import { getPackData } from "@/lib/storage/package-storage";
import { RELEASE_CHANNEL_STYLES, normalizeReleaseChannel, formatLoaderName } from "@/lib/versions";

export interface VersionDropdownSelectorProps {
  onCreateNewVersion?: () => void;
  onManageVersions?: () => void;
}

export function VersionDropdownSelector({
  onCreateNewVersion,
  onManageVersions,
}: VersionDropdownSelectorProps) {
  const { t } = useTranslation();
  const { packSettings, updatePackSettings } = usePack();
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const packData = packSettings?.id ? getPackData(packSettings.id) : null;

  const updatePosition = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const menuWidth = dropdownRef.current?.offsetWidth || 288;
      const menuHeight = dropdownRef.current?.offsetHeight || 280;

      let left = rect.left + window.scrollX;
      if (left + menuWidth > window.innerWidth - 12) {
        left = window.innerWidth - menuWidth - 12;
      }

      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      let top = rect.bottom + window.scrollY + 6;
      if (spaceBelow < menuHeight && spaceAbove > spaceBelow) {
        top = rect.top + window.scrollY - menuHeight - 6;
      }

      setMenuPosition({
        top: Math.max(12, top),
        left: Math.max(12, left),
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updatePosition();
      requestAnimationFrame(updatePosition);
      window.addEventListener("scroll", updatePosition, true);
      window.addEventListener("resize", updatePosition);
    }
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleSelectVersion = (ver: string) => {
    setIsOpen(false);
    if (ver === packSettings.currentVersion) return;
    const rel = packData?.releases?.[ver];
    updatePackSettings({
      currentVersion: ver,
      ...(rel?.minecraft ? { mcVersion: rel.minecraft } : {}),
      ...(rel?.loader?.type ? { loader: rel.loader.type } : {}),
    });
  };

  const versionsList = [...(packSettings.versions || [packSettings.currentVersion])].reverse();

  return (
    <div className="relative inline-block" ref={triggerRef}>
      <TooltipProvider delayDuration={200}>
        <Tooltip open={isOpen ? false : undefined}>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className={`inline-flex items-center gap-1.5 font-mono text-xs px-2.5 py-1 rounded-lg border-2 transition-colors cursor-pointer ${
                isOpen
                  ? "bg-[#FE5000]/10 border-[#FE5000]/60 text-[#FE5000]"
                  : "bg-muted border-border/60 text-muted-foreground hover:text-[#FE5000] hover:border-[#FE5000]/60"
              }`}
            >
              <span>{packSettings.currentVersion}</span>
              <ChevronDown
                className={`w-3 h-3 transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-[#FE5000]" : "opacity-70"
                }`}
              />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={8} className="text-xs">
            <p>{t("packSettings.switchVersionTooltip")}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {typeof window !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                ref={dropdownRef}
                initial={{ opacity: 0, scale: 0.95, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -4 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                style={{
                  position: "absolute",
                  top: `${menuPosition.top}px`,
                  left: `${menuPosition.left}px`,
                }}
                className="w-72 bg-popover border border-border dark:border-[#333333] text-popover-foreground rounded-2xl shadow-2xl p-2 z-[9999] overflow-hidden backdrop-blur-xl flex flex-col"
              >
                <div className="px-3 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Tag className="w-3 h-3 text-[#FE5000]" />
                    {t("packSettings.versionsHeader")}
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {versionsList.length}
                  </span>
                </div>

                <Separator className="bg-border dark:bg-[#333333] my-1.5" />

                <ScrollArea
                  className="max-h-60 w-full [&>[data-radix-scroll-area-viewport]]:max-h-60 [&>[data-radix-scroll-area-viewport]>div]:!block custom-scrollbar"
                  onWheel={(e) => e.stopPropagation()}
                >
                  <div className="flex flex-col gap-0.5 w-full">
                    {versionsList.map((ver) => {
                      const rel = packData?.releases?.[ver];
                      const channel = normalizeReleaseChannel(rel?.releaseType);
                      const style = RELEASE_CHANNEL_STYLES[channel];
                      const isSelected = ver === packSettings.currentVersion;
                      const relMc = rel?.minecraft || packSettings.mcVersion;
                      const relLoader = rel?.loader?.type || packSettings.loader;
                      const count = rel?.installedContent?.length ?? 0;

                      return (
                        <button
                          key={ver}
                          type="button"
                          onClick={() => handleSelectVersion(ver)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-[#FE5000]/10 text-[#FE5000] font-medium"
                              : "text-foreground/85 hover:bg-muted hover:text-foreground"
                          }`}
                        >
                          <div className="flex flex-col text-left min-w-0 gap-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-semibold truncate">{ver}</span>
                              <span className={`text-[9px] px-1.5 py-0 rounded-full border font-semibold ${style.badgeClass}`}>
                                {t(style.labelKey)}
                              </span>
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono truncate">
                              Minecraft {relMc} · {formatLoaderName(relLoader)} · {t("packSettings.itemsCountShort", { count })}
                            </span>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#FE5000] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </ScrollArea>

                {(onCreateNewVersion || onManageVersions) && (
                  <>
                    <Separator className="bg-border dark:bg-[#333333] my-1.5" />
                    <div className="flex flex-col gap-0.5">
                      {onCreateNewVersion && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsOpen(false);
                            onCreateNewVersion();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#FE5000] hover:bg-[#FE5000]/10 transition-colors text-left cursor-pointer"
                        >
                          <Plus className="w-4 h-4 shrink-0 text-[#FE5000]" />
                          <span>{t("packSettings.newVersionShortcut")}</span>
                        </button>
                      )}
                      {onManageVersions && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsOpen(false);
                            onManageVersions();
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors text-left cursor-pointer"
                        >
                          <Settings2 className="w-4 h-4 shrink-0" />
                          <span>{t("packSettings.tabVersions")}</span>
                        </button>
                      )}
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
