"use client";

import React from "react";
import { motion } from "motion/react";
import {
  MOTION_EASE,
  SPRING_SNAPPY,
  TransitionLink,
} from "@/components/motion/MotionPrimitives";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionHref,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.34, ease: MOTION_EASE }}
      className="flex flex-col items-center justify-center rounded-2xl border border-outline bg-surface px-6 py-14 text-center"
    >
      <motion.div
        initial={{ scale: 0.75, rotate: -8 }}
        animate={{ scale: 1, rotate: 0 }}
        whileHover={{ scale: 1.08, rotate: 4 }}
        transition={SPRING_SNAPPY}
        className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-tint text-brand"
      >
        {icon}
      </motion.div>
      <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {actionLabel && actionHref && (
        <motion.div
          whileHover={{ scale: 1.03, y: -1 }}
          whileTap={{ scale: 0.97 }}
          transition={SPRING_SNAPPY}
          className="mt-6"
        >
          <TransitionLink
            href={actionHref}
            className="inline-flex items-center justify-center rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-105"
          >
            {actionLabel}
          </TransitionLink>
        </motion.div>
      )}
      {actionLabel && onAction && !actionHref && (
        <motion.button
          type="button"
          whileHover={{ scale: 1.03, y: -1 }}
          whileTap={{ scale: 0.97 }}
          transition={SPRING_SNAPPY}
          onClick={onAction}
          className="mt-6 inline-flex cursor-pointer items-center justify-center rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-105"
        >
          {actionLabel}
        </motion.button>
      )}
    </motion.section>
  );
}
