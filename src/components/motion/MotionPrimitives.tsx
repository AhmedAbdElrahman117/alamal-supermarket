"use client";

import React from "react";
import Link, { type LinkProps } from "next/link";
import { motion, type HTMLMotionProps, type Variants } from "motion/react";

type ViewTransitionInstance = {
  finished: Promise<void>;
  ready: Promise<void>;
  updateCallbackDone: Promise<void>;
  skipTransition?: () => void;
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => ViewTransitionInstance;
};

let activeTransition: ViewTransitionInstance | null = null;

export function supportsViewTransitions(): boolean {
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as ViewTransitionDocument;
  return !prefersReducedMotion && typeof doc.startViewTransition === "function";
}

/**
 * No-op kept for backward compatibility with AppProviders.
 */
export function ViewTransitionRouteSync() {
  return null;
}

/**
 * Safely invokes the native View Transitions API for synchronous visual state
 * transitions (such as Light/Dark theme and EN/AR direction toggles).
 */
export function startSafeViewTransition(callback: () => void | Promise<void>) {
  if (!supportsViewTransitions()) {
    void callback();
    return;
  }

  const doc = document as ViewTransitionDocument;

  if (activeTransition?.skipTransition) {
    try {
      activeTransition.skipTransition();
    } catch {
      // ignore
    }
    activeTransition = null;
  }

  try {
    const transition = doc.startViewTransition!(() => callback());
    activeTransition = transition;
    transition.finished
      .catch(() => {
        // Ignore AbortError on rapid toggles
      })
      .finally(() => {
        if (activeTransition === transition) {
          activeTransition = null;
        }
      });
  } catch {
    void callback();
  }
}

export type TransitionLinkProps = Omit<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
  keyof LinkProps
> &
  LinkProps & {
    children?: React.ReactNode;
    replace?: boolean;
  };

/**
 * Uses Next.js native Link without blocking InnerLayoutRouter's concurrent
 * RSC transitions; route entrance animation is handled smoothly by template.tsx
 * and CSS @view-transition.
 */
export function TransitionLink({ children, ...rest }: TransitionLinkProps) {
  return <Link {...rest}>{children}</Link>;
}

export const MOTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SPRING_GENTLE = {
  type: "spring" as const,
  stiffness: 280,
  damping: 26,
};

export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.03,
    },
  },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.99 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.34,
      ease: MOTION_EASE,
    },
  },
};

export function MotionSection({
  children,
  className,
  delay = 0,
  ...rest
}: HTMLMotionProps<"section"> & { delay?: number }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.34, delay, ease: MOTION_EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.section>
  );
}

export function MotionStaggerGrid({
  children,
  className,
  ...rest
}: HTMLMotionProps<"div">) {
  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: "some" }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function MotionStaggerItem({
  children,
  className,
  hoverLift = false,
  ...rest
}: HTMLMotionProps<"div"> & { hoverLift?: boolean }) {
  return (
    <motion.div
      variants={staggerItemVariants}
      whileHover={hoverLift ? { y: -4, transition: SPRING_SNAPPY } : undefined}
      whileTap={hoverLift ? { scale: 0.985 } : undefined}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function MotionCard({
  children,
  className,
  ...rest
}: HTMLMotionProps<"div">) {
  return (
    <motion.div
      whileHover={{ y: -4, transition: SPRING_SNAPPY }}
      whileTap={{ scale: 0.99 }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
