import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { SiteHeader } from "./components/SiteHeader";
import { SiteFooter } from "./components/SiteFooter";
import { Home } from "./routes/Home";
import { Actualidad } from "./routes/Actualidad";
import { Historia } from "./routes/Historia";
import { Jugadores } from "./routes/Jugadores";
import { JugadorFicha } from "./routes/JugadorFicha";
import { NotFound } from "./routes/NotFound";
import { easeOutExpo } from "./components/motion";

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  enter: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

export function App() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <SiteHeader />
      <main className="app-main">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial="initial"
            animate="enter"
            exit="exit"
            variants={pageVariants}
            transition={{ duration: 0.4, ease: easeOutExpo }}
          >
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/actualidad" element={<Actualidad />} />
              <Route path="/historia" element={<Historia />} />
              <Route path="/jugadores" element={<Jugadores />} />
              <Route path="/jugadores/:carne" element={<JugadorFicha />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>
      <SiteFooter />
    </div>
  );
}
