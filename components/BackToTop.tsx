"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 700);

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.a
          href="#home"
          aria-label="Back to top"
          initial={{ opacity: 0, y: 20, scale: 0.88 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.88 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-5 left-5 z-40 grid h-11 w-11 place-items-center rounded-full border border-[#0B2A38]/12 bg-white text-[#0B2A38] shadow-[0_12px_28px_rgba(11,42,56,0.16)] hover:border-[#1574A3] hover:bg-[#1574A3] hover:text-white sm:bottom-7 sm:left-7 sm:h-12 sm:w-12"
        >
          <ArrowUp className="h-4.5 w-4.5" strokeWidth={2.25} />
        </motion.a>
      )}
    </AnimatePresence>
  );
}
