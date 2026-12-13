"use client";

import React from "react";
import Image from "next/image";
import { motion } from "motion/react";
import logoImage from "../../../assets/logo.jpeg";
import { MOTION_EASE, SPRING_SNAPPY } from "@/components/motion/MotionPrimitives";

interface AuthCardShellProps {
  icon?: React.ReactNode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthCardShell({ icon, title, subtitle, children }: AuthCardShellProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.36, ease: MOTION_EASE }}
      className="mx-auto my-4 w-full max-w-md"
    >
      <div className="rounded-2xl border border-outline bg-surface p-6 shadow-xs transition-shadow hover:shadow-md sm:p-8">
        <header className="mb-6 flex flex-col items-center text-center">
          {icon ? (
            <motion.div
              initial={{ scale: 0.75, rotate: -8 }}
              animate={{ scale: 1, rotate: 0 }}
              whileHover={{ scale: 1.08, rotate: -4 }}
              transition={SPRING_SNAPPY}
              className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-tint text-brand"
            >
              {icon}
            </motion.div>
          ) : (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              whileHover={{ scale: 1.06, rotate: -3 }}
              transition={SPRING_SNAPPY}
              className="relative mb-3 h-16 w-16 overflow-hidden rounded-2xl border border-outline bg-[#fcfaf2] shadow-xs"
            >
              <Image
                src={logoImage}
                alt="El Amal Market"
                fill
                sizes="64px"
                className="object-cover"
              />
            </motion.div>
          )}
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{subtitle}</p>
        </header>
        {children}
      </div>
    </motion.section>
  );
}
