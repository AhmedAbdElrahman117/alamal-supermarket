"use client";

import React, { useEffect } from "react";
import { motion } from "motion/react";
import { MOTION_EASE, supportsViewTransitions } from "@/components/motion/MotionPrimitives";

let hasHydrated = false;

export default function Template({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    hasHydrated = true;
  }, []);

  // Avoid SSR hydration mismatch on initial load and avoid capturing an
  // opacity:0 blank frame when the browser's View Transitions API is active.
  const useMotionFallback = hasHydrated && !supportsViewTransitions();

  return (
    <motion.div
      initial={useMotionFallback ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: MOTION_EASE }}
    >
      {children}
    </motion.div>
  );
}
