import { Package, ChevronRight, Copy, Check, Settings, Server } from "lucide-react";
import { useState, MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

import { usePack } from "@/context/pack-context";
import { findServerLinkedToPack } from "@/lib/storage/server-storage";
import { PackageDropdownSelector } from "@/components/common/package-dropdown-selector";
import { VersionDropdownSelector } from "@/components/common/version-dropdown-selector";
import { ActionButton } from "@/components/common/action-button";
import { EditorTopbarProps } from "@/types";

export default function EditorTopbar({
  onOpenSettings,
  onOpenServer,
}: EditorTopbarProps & { onOpenServer?: () => void }) {
  const { t } = useTranslation();
  const { packSettings, setIsCreatePackModalOpen, loaders } = usePack();
  const [copied, setCopied] = useState<boolean>(false);

  const loaderObj = loaders.find(l => l.id === packSettings.loader);
  const loaderName = loaderObj ? loaderObj.name : packSettings.loader;
  const linkedServer = findServerLinkedToPack(packSettings?.id);

  const handleCopyId = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (packSettings?.id) {
      navigator.clipboard.writeText(packSettings.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCreateNewProject = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsCreatePackModalOpen(true);
    onOpenSettings(null, true);
  };

  return (
    <div className="h-14 border-b border-border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex items-center justify-between px-6 sticky top-[65px] z-40">
      
      {/* Breadcrumbs & Project Switcher */}
      <Breadcrumb>
        <BreadcrumbList className="text-sm sm:gap-2">
          <BreadcrumbItem>
            <Package className="w-4 h-4 text-[#FE5000]" />
          </BreadcrumbItem>
          
          <BreadcrumbItem className="relative">
            <div className="flex items-center gap-1">
              <TooltipProvider delayDuration={150}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <BreadcrumbPage 
                      onClick={() => onOpenSettings("name")}
                      className="font-semibold text-foreground cursor-pointer hover:text-[#FE5000] hover:underline transition-colors"
                    >
                      {packSettings.name}
                    </BreadcrumbPage>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" sideOffset={8} className="shadow-xl p-2.5 flex items-center gap-2 rounded-xl">
                    <span className="text-xs font-mono text-muted-foreground">ID: {packSettings.id}</span>
                    <button 
                      onClick={handleCopyId}
                      className="p-1 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              {/* Componentized Package Dropdown Selector */}
              <PackageDropdownSelector
                mode="topbar"
                onCreateNewPack={handleCreateNewProject}
              />
            </div>
          </BreadcrumbItem>
          
          <BreadcrumbSeparator className="text-muted-foreground/40">
            <ChevronRight className="w-4 h-4" />
          </BreadcrumbSeparator>
          
          <BreadcrumbItem>
            <BreadcrumbPage 
              onClick={() => onOpenSettings("mcVersion")}
              className="text-muted-foreground hover:text-[#FE5000] hover:underline cursor-pointer font-normal transition-colors"
            >
              Minecraft {packSettings.mcVersion}
            </BreadcrumbPage>
          </BreadcrumbItem>
          
          <BreadcrumbSeparator className="text-muted-foreground/40">
            <ChevronRight className="w-4 h-4" />
          </BreadcrumbSeparator>
          
          <BreadcrumbItem>
            <BreadcrumbPage 
              onClick={() => onOpenSettings("loader")}
              className="text-muted-foreground hover:text-[#FE5000] hover:underline cursor-pointer font-normal transition-colors"
            >
              {loaderName}
            </BreadcrumbPage>
          </BreadcrumbItem>
          
          <BreadcrumbSeparator className="text-muted-foreground/40">
            <ChevronRight className="w-4 h-4" />
          </BreadcrumbSeparator>
          
          <BreadcrumbItem>
            <VersionDropdownSelector
              onCreateNewVersion={() => onOpenSettings("new-version")}
              onManageVersions={() => onOpenSettings("version")}
            />
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Right actions: Server & Settings buttons */}
      <div className="flex items-center gap-2">
        {onOpenServer && (
          <ActionButton
            color={linkedServer ? "orange" : "zinc"}
            icon={<Server className="w-3.5 h-3.5" />}
            label="Server"
            tooltip={
              linkedServer
                ? `Abrir ${linkedServer.name}`
                : "Vincula un MODPKG Server a este MODPKG"
            }
            tooltipSide="bottom"
            tooltipSideOffset={8}
            onClick={onOpenServer}
          />
        )}
        <ActionButton
          color="zinc"
          icon={<Settings className="w-3.5 h-3.5" />}
          label={t("editor.topbar.settings")}
          tooltip={t("editor.topbar.settingsTooltip")}
          tooltipSide="bottom"
          tooltipSideOffset={8}
          onClick={() => onOpenSettings()}
        />
      </div>

    </div>
  );
}
