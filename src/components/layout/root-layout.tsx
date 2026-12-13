import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { LayoutGroup, AnimatePresence, motion } from "framer-motion";
import Header from "./header";
import Footer from "./footer";
import { PackProvider } from "@/context/pack-context";
import { Toaster } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/components/common/app-error-boundary";

export default function RootLayout() {
  const location = useLocation();
  const isHome = location.pathname === "/";

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <PackProvider>
      <div className="flex flex-col bg-background text-foreground font-['Poppins'] min-h-[100dvh] overflow-x-clip transition-colors duration-200">
        <LayoutGroup id="header-logo">
          <Header />
        </LayoutGroup>
        <main className="flex-1 flex flex-col relative">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>

          <AnimatePresence>
            {isHome && (
              <LayoutGroup id="header-logo">
                <motion.div
                  key="home-logo-overlay"
                  className="pointer-events-none flex flex-col items-center justify-center max-[1139px]:justify-start py-10 px-4 max-[1139px]:pt-7 max-[1139px]:pb-0"
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    minHeight: "calc(100vh - 65px)",
                    zIndex: 10,
                  }}
                  exit={{ opacity: 0, transition: { duration: 0, delay: 0.7 } }}
                >
                  <motion.img
                    layoutId="logo"
                    src="/banner.svg"
                    alt="MODPKG Banner Logo"
                    draggable="false"
                    className="select-none h-[150px] mb-11 max-[1139px]:h-[76px] sm:max-[1139px]:h-[96px] max-[1139px]:mb-0 w-auto max-w-full"
                    transition={{ type: "spring", stiffness: 180, damping: 26 }}
                  />
                  <div className="w-full max-w-[1140px] h-[500px] shrink-0 max-[1139px]:hidden" />
                </motion.div>
              </LayoutGroup>
            )}
          </AnimatePresence>
        </main>
        <Footer />
        <Toaster />
      </div>
    </PackProvider>
  );
}
