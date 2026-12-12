import { Link, useLocation } from "react-router-dom";
import { User, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { motion } from "framer-motion";
import modpkgLogo from "/banner.svg";
import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { AlertsDropdown } from "./alerts-dropdown";

export default function Header() {
  const { t } = useTranslation();
  const location = useLocation();
  const isHome = location.pathname === "/";
  const isServerPage = location.pathname.startsWith("/server/");

  // Distance from left edge for the nav when the logo is visible in the header
  // Logo aspect ratio is 586:200 with height 36px (h-9) -> width ~105.5px + 24px gap = ~130px
  const LOGO_NAV_OFFSET = 130;

  // Only disable pointer events during the layout spring animation when transitioning to/from Home
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const prevPathRef = useRef<string>(location.pathname);

  useEffect(() => {
    const fromHome = prevPathRef.current === "/";
    const toHome = location.pathname === "/";
    prevPathRef.current = location.pathname;

    // Only apply temporary transition lock if animating between home and an internal page
    if (fromHome !== toHome) {
      setIsTransitioning(true);
      const t = setTimeout(() => setIsTransitioning(false), 500);
      return () => clearTimeout(t);
    } else {
      setIsTransitioning(false);
    }
  }, [location.pathname]);

  const navLinks = [
    { name: t("nav.home"), path: "/" },
    { name: t("nav.editor"), path: "/editor" },
    { name: t("nav.myResources"), path: "/my-resources" },
    { name: t("nav.myModpkgs"), path: "/library" },
    { name: "Servers", path: "/servers" },
    { name: t("nav.discover"), path: "/discover" },
    { name: t("nav.docs"), path: "/docs" },
  ];

  const isHomeTransition = isHome || prevPathRef.current === "/" || isTransitioning;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-colors duration-200">
      <div
        className={`flex h-16 items-center justify-between px-6 mx-auto w-full ${isHomeTransition ? "" : "transition-[max-width] duration-300"} ${isServerPage ? "max-w-6xl" : "max-w-[1920px]"}`}
        style={isHomeTransition ? undefined : { transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)" }}
      >

        <div className="relative flex items-center h-full">
          <motion.div
            className={`flex items-center ${isServerPage ? "relative" : "absolute inset-y-0 left-0"} ${isHome || isTransitioning ? "pointer-events-none" : ""}`}
            initial={false}
            animate={{ opacity: isHome ? 0 : 1 }}
            transition={{ duration: 0.25 }}
          >
            <Link
              to="/"
              className={`flex items-center pr-2 transition-transform shrink-0 ${isTransitioning ? "" : "hover:scale-105"}`}
            >
              <motion.img
                layoutId="logo"
                src={modpkgLogo}
                alt="MODPKG Logo"
                draggable="false"
                className="h-9 w-auto aspect-[586/200] select-none max-w-none"
                transition={{ type: "spring", stiffness: 180, damping: 26 }}
              />
            </Link>
          </motion.div>

          {!isServerPage && (
            <motion.nav
              initial={false}
              animate={{ paddingLeft: isHome ? 0 : LOGO_NAV_OFFSET }}
              transition={{ type: "spring", stiffness: 200, damping: 30 }}
              className="hidden md:flex items-center gap-6"
            >
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    className={`text-sm font-medium transition-colors duration-150 hover:text-[#FE5000] dark:hover:text-[#FE5000] active:text-[#FE5000] dark:active:text-[#FE5000] focus:text-[#FE5000] dark:focus:text-[#FE5000] ${
                      isActive 
                        ? "text-[#FE5000] dark:text-[#FE5000] underline underline-offset-[6px] decoration-2 decoration-[#FE5000]" 
                        : "text-zinc-600 dark:text-zinc-300"
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </motion.nav>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <AlertsDropdown />

          <TooltipProvider delayDuration={150}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className={`${isServerPage ? "flex" : "hidden md:flex"} items-center gap-2 bg-[#FE5000] hover:bg-[#E04700] text-white font-medium rounded-xl px-4 h-9 shadow-sm shadow-[#FE5000]/25 outline outline-2 outline-transparent hover:outline-[#FE5000] hover:outline-offset-[3px] active:scale-95 duration-200 transition-all cursor-pointer border-0`}
                >
                  <User className="h-4 w-4 text-white" />
                  <span className="text-sm font-semibold">{t("nav.signIn")}</span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" sideOffset={8} className="font-medium text-xs shadow-xl">
                <p>{t("nav.comingSoon")}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {!isServerPage && (
            <Button variant="ghost" size="icon" className="md:hidden text-zinc-600 dark:text-zinc-300 hover:text-[#FE5000] dark:hover:text-[#FE5000] hover:bg-muted/50 rounded-xl">
              <Menu className="h-6 w-6" />
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
