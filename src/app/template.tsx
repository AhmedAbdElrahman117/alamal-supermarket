"use client";

import React, { useEffect } from "react";
import { motion } from "motion/react";
import { MOTION_EASE } from "@/components/motion/MotionPrimitives";

let hasHydrated = false;

export default function Template({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    hasHydrated = true;
  }, []);

  return (
    <motion.div
      initial={hasHydrated ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: MOTION_EASE }}
    >
      {children}
    </motion.div>
  );
}
