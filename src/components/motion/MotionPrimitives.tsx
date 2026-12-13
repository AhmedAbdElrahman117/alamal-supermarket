"use client";

import React, { startTransition, useCallback, useLayoutEffect } from "react";
import Link, { type LinkProps } from "next/link";
import { usePathname, useRouter } from "next/navigation";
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

let pendingRouteResolve: (() => void) | null = null;
let pendingRouteTimer: ReturnType<typeof setTimeout> | null = null;
let activeTransition: ViewTransitionInstance | null = null;

function flushPendingRouteTransition() {
  if (pendingRouteTimer) {
    clearTimeout(pendingRouteTimer);
    pendingRouteTimer = null;
  }
  if (pendingRouteResolve) {
    const resolve = pendingRouteResolve;
    pendingRouteResolve = null;
    resolve();
  }
}

export function supportsViewTransitions(): boolean {
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as ViewTransitionDocument;
  return !prefersReducedMotion && typeof doc.startViewTransition === "function";
}

/**
 * Mounted once in AppProviders so any in-flight View Transition resolves
 * the exact frame React commits the new route.
 */
export function ViewTransitionRouteSync() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    flushPendingRouteTransition();
  }, [pathname]);

  return null;
}

export function startSafeViewTransition(
  callback: () => void | Promise<void>,
  options?: { waitForRouteCommit?: boolean }
) {
  if (!supportsViewTransitions()) {
    void callback();
    return;
  }

  const doc = document as ViewTransitionDocument;

  // Cancel any previous in-flight transition cleanly so rapid nav clicks never break up
  flushPendingRouteTransition();
  if (activeTransition?.skipTransition) {
    try {
      activeTransition.skipTransition();
    } catch {
      // ignore
    }
    activeTransition = null;
  }

  try {
    const transition = doc.startViewTransition!(() => {
      if (!options?.waitForRouteCommit) {
        return callback();
      }
      return new Promise<void>((resolve) => {
        pendingRouteResolve = resolve;
        // Safety fallback so slow server fetches never freeze the screen
        pendingRouteTimer = setTimeout(() => {
          flushPendingRouteTransition();
        }, 260);
        void callback();
      });
    });

    activeTransition = transition;
    transition.finished
      .catch(() => {
        // Ignore AbortError when user clicks another link rapidly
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

export function TransitionLink({
  href,
  onClick,
  replace = false,
  target,
  ...rest
}: TransitionLinkProps) {
  const router = useRouter();
  const pathname = usePathname();

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      onClick?.(e);
      if (e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (target && target !== "_self") return;

      const hrefString = typeof href === "string" ? href : href.pathname || "";
      if (
        !hrefString ||
        hrefString.startsWith("http") ||
        hrefString.startsWith("mailto:") ||
        hrefString.startsWith("tel:") ||
        hrefString.startsWith("#")
      ) {
        return;
      }

      const currentFull =
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : pathname;
      if (hrefString === currentFull) return;

      const targetPathname = hrefString.split("?")[0];
      const isRouteChange = targetPathname !== pathname;

      e.preventDefault();
      if (!isRouteChange) {
        startTransition(() => {
          if (replace) {
            router.replace(hrefString);
          } else {
            router.push(hrefString);
          }
        });
        return;
      }

      startSafeViewTransition(
        () => {
          startTransition(() => {
            if (replace) {
              router.replace(hrefString);
            } else {
              router.push(hrefString);
            }
          });
        },
        { waitForRouteCommit: true }
      );
    },
    [href, onClick, pathname, replace, router, target]
  );

  return <Link href={href} target={target} replace={replace} onClick={handleClick} {...rest} />;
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
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.38, delay, ease: MOTION_EASE }}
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
      viewport={{ once: true, amount: 0.06 }}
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
