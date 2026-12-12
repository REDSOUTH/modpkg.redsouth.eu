import { useState, useEffect, ChangeEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Server,
  Plus,
  ExternalLink,
  Trash2,
  Globe,
  EyeOff,
  Lock,
  Wrench,
  Package,
  X,
  Link2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import { ActionButton } from "@/components/common/action-button";
import { DeleteConfirmDialog } from "@/components/common/delete-confirm-dialog";
import { ServersSidebar } from "./components/servers-sidebar";
import { usePack } from "@/context/pack-context";
import {
  getServersIndex,
  saveServersIndex,
  getServerDataAsync,
  saveServerData,
  deleteServerStorage,
  resolveSafeServerSlug,
  DEFAULT_SERVER_PROFILE,
} from "@/lib/storage/server-storage";
import { formatLoaderName } from "@/lib/versions";
import { ServerSettings } from "@/types";
import { toast } from "sonner";

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
      {children}
    </label>
  );
}

export default function ServersPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { packagesList } = usePack();

  const [servers, setServers] = useState<ServerSettings[]>(() => getServersIndex());
  const [logosMap, setLogosMap] = useState<Record<string, string>>({});

  // Sidebar filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVisibility, setSelectedVisibility] = useState("all");
  const [selectedLinkFilter, setSelectedLinkFilter] = useState("all");

  // Create dialog state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [isSlugCustom, setIsSlugCustom] = useState(false);
  const [ip, setIp] = useState("");
  const [linkedPackId, setLinkedPackId] = useState<string>("none");

  // Delete dialog state
  const [serverToDelete, setServerToDelete] = useState<ServerSettings | null>(null);

  useEffect(() => {
    document.title = "MODPKG — Servers";
  }, []);

  useEffect(() => {
    let mounted = true;
    servers.forEach((srv) => {
      getServerDataAsync(srv.id).then((data) => {
        if (!mounted || !data.logoUrl) return;
        setLogosMap((prev) => ({ ...prev, [srv.id]: data.logoUrl! }));
      });
    });
    return () => {
      mounted = false;
    };
  }, [servers]);

  useEffect(() => {
    const linkParam = searchParams.get("link");
    if (linkParam && packagesList.some((p) => p.id === linkParam)) {
      const targetPack = packagesList.find((p) => p.id === linkParam);
      setName(targetPack ? `${targetPack.name} Server` : "");
      setSlug(targetPack ? resolveSafeServerSlug(targetPack.id, servers) : "");
      setIsSlugCustom(false);
      setLinkedPackId(linkParam);
      setIp("");
      setIsCreateOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, packagesList]);

  const openCreateDialog = () => {
    setName("");
    setSlug("");
    setIsSlugCustom(false);
    setIp("");
    setLinkedPackId("none");
    setIsCreateOpen(true);
  };

  const handleNameChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    if (!isSlugCustom) {
      const cleaned = val
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9._-]/g, "");
      setSlug(cleaned);
    }
  };

  const handleCreateServer = () => {
    if (!name.trim()) return;
    const finalSlug = resolveSafeServerSlug(slug || name, servers);
    const chosenPack =
      linkedPackId !== "none" ? packagesList.find((p) => p.id === linkedPackId) : undefined;
    const now = new Date().toISOString();

    const newServer: ServerSettings = {
      id: finalSlug,
      slug: finalSlug,
      name: name.trim(),
      ip: ip.trim() || undefined,
      visibility: "public",
      linkedPackId: chosenPack?.id,
      offeredVersions: chosenPack ? [...(chosenPack.versions || [chosenPack.currentVersion])] : [],
      latestVersion: chosenPack?.currentVersion,
      maintenanceEnabled: false,
      createdAt: now,
      updatedAt: now,
    };

    const nextList = [newServer, ...servers];
    setServers(nextList);
    saveServersIndex(nextList);
    saveServerData(newServer.id, {
      ...DEFAULT_SERVER_PROFILE,
      ip: ip.trim(),
      description: chosenPack?.description || "",
    });

    setIsCreateOpen(false);
    toast.success(`Servidor "${newServer.name}" creado`);
    navigate(`/server/${encodeURIComponent(newServer.slug)}`);
  };

  const handleConfirmDelete = () => {
    if (!serverToDelete) return;
    const nextList = servers.filter((s) => s.id !== serverToDelete.id);
    setServers(nextList);
    saveServersIndex(nextList);
    deleteServerStorage(serverToDelete.id);
    setServerToDelete(null);
    toast.success("Servidor eliminado");
  };

  const filteredServers = servers.filter((srv) => {
    if (selectedVisibility !== "all" && srv.visibility !== selectedVisibility) {
      return false;
    }
    if (selectedLinkFilter === "linked" && !srv.linkedPackId) {
      return false;
    }
    if (selectedLinkFilter === "unlinked" && srv.linkedPackId) {
      return false;
    }
    if (selectedLinkFilter === "maintenance" && !srv.maintenanceEnabled) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchName = srv.name.toLowerCase().includes(q);
      const matchSlug = srv.slug.toLowerCase().includes(q);
      const matchIp = (srv.ip || "").toLowerCase().includes(q);
      return matchName || matchSlug || matchIp;
    }
    return true;
  });

  const getVisibilityBadge = (vis: ServerSettings["visibility"]) => {
    if (vis === "private") {
      return { label: "Privado", icon: Lock, className: "bg-rose-500/15 text-rose-400 border-rose-500/30" };
    }
    if (vis === "unlisted") {
      return { label: "No listado", icon: EyeOff, className: "bg-amber-500/15 text-amber-400 border-amber-500/30" };
    }
    return { label: "Público", icon: Globe, className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" };
  };

  return (
    <>
      <div className="flex w-full max-w-[1920px] mx-auto bg-background min-h-[calc(100vh-65px)]">
        {/* Sidebar matching LibraryPage */}
        <ServersSidebar
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedVisibility={selectedVisibility}
          setSelectedVisibility={setSelectedVisibility}
          selectedLinkFilter={selectedLinkFilter}
          setSelectedLinkFilter={setSelectedLinkFilter}
          onCreateServer={openCreateDialog}
        />

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-col px-6 pt-5 pb-6">
            <div className="mb-6">
              <h2 className="text-3xl font-bold text-foreground">MODPKG Servers</h2>
              <p className="text-xs text-[#FE5000] font-semibold mt-1">
                {filteredServers.length === 1
                  ? "Mostrando 1 servidor"
                  : `Mostrando ${filteredServers.length} servidores`}
              </p>
            </div>

            {filteredServers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-8">
                {filteredServers.map((srv) => {
                  const vis = getVisibilityBadge(srv.visibility);
                  const VisIcon = vis.icon;
                  const linkedPack = srv.linkedPackId
                    ? packagesList.find((p) => p.id === srv.linkedPackId)
                    : undefined;

                  return (
                    <div
                      key={srv.id}
                      onClick={() => navigate(`/server/${encodeURIComponent(srv.slug || srv.id)}`)}
                      className="group p-4 rounded-2xl bg-card border border-border hover:border-[#FE5000]/50 transition-all cursor-pointer flex flex-col gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-muted dark:bg-[#141414] border border-border overflow-hidden flex items-center justify-center shrink-0">
                            {logosMap[srv.id] ? (
                              <img src={logosMap[srv.id]} alt={srv.name} className="w-full h-full object-cover" />
                            ) : (
                              <Server className="w-5 h-5 text-[#FE5000]" />
                            )}
                          </div>
                          <div className="flex flex-col min-w-0 justify-center">
                            <span className="font-bold text-sm text-foreground truncate group-hover:text-[#FE5000] transition-colors">
                              {srv.name}
                            </span>
                          </div>
                        </div>
                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ActionButton
                            type="button"
                            size="sm"
                            color="zinc"
                            tooltip="Abrir página"
                            onClick={() => navigate(`/server/${encodeURIComponent(srv.slug || srv.id)}`)}
                            icon={<ExternalLink className="w-3.5 h-3.5" />}
                          />
                          <ActionButton
                            type="button"
                            size="sm"
                            color="red"
                            tooltip="Eliminar server"
                            onClick={() => setServerToDelete(srv)}
                            icon={<Trash2 className="w-3.5 h-3.5" />}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${vis.className}`}>
                          <VisIcon className="w-2.5 h-2.5" />
                          {vis.label}
                        </span>
                        {srv.maintenanceEnabled && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                            <Wrench className="w-2.5 h-2.5" />
                            Mantenimiento
                          </span>
                        )}
                        {srv.ip && (
                          <span className="text-[10px] font-mono text-muted-foreground bg-muted dark:bg-[#141414] px-2 py-0.5 rounded-full border border-border">
                            {srv.ip}
                          </span>
                        )}
                      </div>

                      <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                        {linkedPack ? (
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <Package className="w-3.5 h-3.5 text-[#FE5000] shrink-0" />
                            <span className="truncate">{linkedPack.name}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 opacity-70">
                            <Link2 className="w-3.5 h-3.5" />
                            Sin MODPKG vinculado
                          </span>
                        )}
                        {srv.latestVersion && (
                          <span className="font-mono text-[#FE5000] font-semibold shrink-0">
                            {srv.latestVersion}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-16 flex flex-col items-center justify-center">
                <Empty className="w-full max-w-xl mx-auto py-8">
                  <EmptyHeader>
                    <EmptyMedia variant="icon" className="bg-[#FE5000]/10 text-[#FE5000]">
                      <Server className="w-8 h-8" />
                    </EmptyMedia>
                    <EmptyTitle className="text-foreground text-xl font-bold">
                      {servers.length === 0 ? "No tienes ningún Server todavía" : "Ningún servidor coincide"}
                    </EmptyTitle>
                    <EmptyDescription className="text-muted-foreground max-w-md mx-auto text-sm mt-1">
                      {servers.length === 0
                        ? "Crea una página pública para tu servidor, vincúlala a cualquier MODPKG y controla qué versiones se ofrecen en el launcher."
                        : "Prueba ajustando los filtros de búsqueda, visibilidad o estado en el panel lateral."}
                    </EmptyDescription>
                  </EmptyHeader>
                  <div className="mt-4 flex justify-center">
                    <button
                      type="button"
                      onClick={openCreateDialog}
                      className="bg-[#FE5000] hover:bg-[#e04700] text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all duration-200 flex items-center gap-1.5 shadow-md shadow-[#FE5000]/20 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Nuevo Server</span>
                    </button>
                  </div>
                </Empty>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Server Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent
          hideClose
          className="sm:max-w-lg bg-card border border-border p-0 gap-0 overflow-hidden shadow-2xl rounded-2xl text-foreground"
        >
          <DialogHeader className="p-5 px-6 border-b border-border flex flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-3">
              <Server className="w-7 h-7 text-[#FE5000] shrink-0" />
              <div>
                <DialogTitle className="text-lg font-bold text-foreground">Crear MODPKG Server</DialogTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Configura los datos básicos y opcionalmente vincula un MODPKG.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-muted cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </DialogHeader>

          <div className="p-6 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <FieldLabel>Nombre del servidor</FieldLabel>
              <Input
                autoFocus
                value={name}
                onChange={handleNameChange}
                placeholder="ej. REDSOUTH Survival"
                className="bg-muted/70 border-2 border-border h-11 rounded-xl text-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <FieldLabel>URL / Slug</FieldLabel>
              <div className="flex items-center bg-muted/70 border-2 border-border rounded-xl h-11 px-3 focus-within:border-[#FE5000]">
                <span className="text-xs font-mono text-muted-foreground shrink-0">/server/</span>
                <input
                  value={slug}
                  onChange={(e) => {
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/\s+/g, "-")
                        .replace(/[^a-z0-9._-]/g, "")
                    );
                    setIsSlugCustom(true);
                  }}
                  placeholder="redsouth-survival"
                  className="bg-transparent border-0 outline-none focus:outline-none text-xs font-mono text-foreground w-full"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <FieldLabel>MODPKG vinculado (Opcional)</FieldLabel>
              <Select value={linkedPackId} onValueChange={setLinkedPackId}>
                <SelectTrigger className="bg-muted/70 border-2 border-border h-11 rounded-xl text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border-2 border-border rounded-xl">
                  <SelectItem value="none">Ninguno por ahora</SelectItem>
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
            </div>

            <div className="flex flex-col gap-1.5">
              <FieldLabel>IP del servidor (Opcional)</FieldLabel>
              <Input
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                placeholder="ej. play.redsouth.eu"
                className="bg-muted/70 border-2 border-border h-11 rounded-xl font-mono text-xs"
              />
            </div>
          </div>

          <DialogFooter className="p-4 px-6 border-t border-border bg-card flex sm:justify-end">
            <Button
              type="button"
              disabled={!name.trim()}
              onClick={handleCreateServer}
              className="bg-[#FE5000] hover:bg-[#E04700] text-white rounded-xl h-10 px-6 text-xs font-semibold border-0 cursor-pointer"
            >
              Crear y configurar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DeleteConfirmDialog
        isOpen={Boolean(serverToDelete)}
        onClose={() => setServerToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Eliminar MODPKG Server"
        itemName={serverToDelete?.name}
        description="¿Seguro que deseas eliminar este servidor? El MODPKG vinculado NO se verá afectado."
      />
    </>
  );
}
