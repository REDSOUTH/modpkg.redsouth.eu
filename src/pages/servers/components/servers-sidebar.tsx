import { Server, Plus, Layers, Globe, EyeOff, Lock, Wrench, Package } from "lucide-react";
import { SearchInput } from "@/components/common/search-input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export interface ServersSidebarProps {
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  selectedVisibility: string;
  setSelectedVisibility: (v: string) => void;
  selectedLinkFilter: string;
  setSelectedLinkFilter: (v: string) => void;
  onCreateServer: () => void;
}

export function ServersSidebar({
  searchQuery,
  setSearchQuery,
  selectedVisibility,
  setSelectedVisibility,
  selectedLinkFilter,
  setSelectedLinkFilter,
  onCreateServer,
}: ServersSidebarProps) {
  return (
    <aside
      className="w-80 shrink-0 border-r border-border bg-background flex flex-col z-30 overflow-hidden sticky transition-colors duration-200"
      style={{ top: 65, height: "calc(100vh - 65px)" }}
    >
      {/* Top section */}
      <div className="p-5 pb-4 flex flex-col gap-4 shrink-0">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-[#FE5000]" />
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
            Gestor de Servers
          </span>
        </div>

        <button
          type="button"
          onClick={onCreateServer}
          className="w-full bg-[#FE5000] hover:bg-[#e04700] text-white text-xs font-semibold px-4 py-2.5 rounded-xl active:scale-95 transition-all duration-200 flex items-center justify-center gap-1.5 shadow-md shadow-[#FE5000]/15 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Nuevo Server</span>
        </button>
      </div>

      <div className="px-5 shrink-0">
        <Separator className="bg-border w-full" />
      </div>

      <ScrollArea className="flex-1 min-h-0">
        <div className="flex flex-col gap-6 p-5">
          {/* Search */}
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Buscar server por nombre, IP..."
            label="Buscar"
          />

          {/* Visibility filter badges */}
          <div className="flex flex-col gap-2.5 w-full">
            <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest pl-1">
              Visibilidad
            </h3>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: "all", label: "Todos", icon: Layers },
                { id: "public", label: "Público", icon: Globe },
                { id: "unlisted", label: "No listado", icon: EyeOff },
                { id: "private", label: "Privado", icon: Lock },
              ].map((badge) => {
                const isActive = selectedVisibility === badge.id;
                const Icon = badge.icon;
                return (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={() => setSelectedVisibility(badge.id)}
                    className={cn(
                      "flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border-0 transition-all cursor-pointer select-none",
                      isActive
                        ? "bg-[#FE5000] text-white"
                        : "bg-muted dark:bg-[#1E1E1E] text-muted-foreground hover:bg-muted/80 dark:hover:bg-[#252525] hover:text-foreground"
                    )}
                  >
                    <Icon className={cn("w-3.5 h-3.5 shrink-0", isActive ? "text-white" : "text-muted-foreground")} />
                    <span>{badge.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Link / Status filter badges */}
          <div className="flex flex-col gap-2.5 w-full">
            <h3 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest pl-1">
              Estado y Vinculación
            </h3>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: "all", label: "Todos", icon: Layers },
                { id: "linked", label: "Con MODPKG", icon: Package },
                { id: "unlinked", label: "Sin vincular", icon: Server },
                { id: "maintenance", label: "Mantenimiento", icon: Wrench },
              ].map((badge) => {
                const isActive = selectedLinkFilter === badge.id;
                const Icon = badge.icon;
                return (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={() => setSelectedLinkFilter(badge.id)}
                    className={cn(
                      "flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border-0 transition-all cursor-pointer select-none",
                      isActive
                        ? "bg-[#FE5000] text-white"
                        : "bg-muted dark:bg-[#1E1E1E] text-muted-foreground hover:bg-muted/80 dark:hover:bg-[#252525] hover:text-foreground"
                    )}
                  >
                    <Icon className={cn("w-3.5 h-3.5 shrink-0", isActive ? "text-white" : "text-muted-foreground")} />
                    <span>{badge.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </ScrollArea>
    </aside>
  );
}
