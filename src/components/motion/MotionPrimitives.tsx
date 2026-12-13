"use client";

import React, { useCallback } from "react";
import Link, { type LinkProps } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, type HTMLMotionProps, type Variants } from "motion/react";

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => {
    finished: Promise<void>;
    ready: Promise<void>;
    updateCallbackDone: Promise<void>;
  };
};

export function startSafeViewTransition(callback: () => void | Promise<void>) {
  if (typeof document === "undefined") {
    void callback();
    return;
  }

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const doc = document as ViewTransitionDocument;
  if (!prefersReducedMotion && typeof doc.startViewTransition === "function") {
    doc.startViewTransition(() => callback());
  } else {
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
      if (!hrefString || hrefString.startsWith("http") || hrefString.startsWith("mailto:") || hrefString.startsWith("tel:") || hrefString.startsWith("#")) {
        return;
      }

      if (hrefString === pathname) return;

      e.preventDefault();
      startSafeViewTransition(() => {
        if (replace) {
          router.replace(hrefString);
        } else {
          router.push(hrefString);
        }
      });
    },
    [href, onClick, pathname, replace, router, target]
  );

  return <Link href={href} target={target} replace={replace} onClick={handleClick} {...rest} />;
}

export const MOTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 420,
  damping: 30,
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
      staggerChildren: 0.055,
      delayChildren: 0.04,
    },
  },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.38,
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
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.42, delay, ease: MOTION_EASE }}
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
      viewport={{ once: true, amount: 0.08 }}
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
