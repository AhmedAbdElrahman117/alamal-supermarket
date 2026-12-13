import React from "react";
import type { Metadata } from "next";
import { AboutClient } from "@/components/about/AboutClient";

export const metadata: Metadata = {
  title: "About Us — عن الأمل ماركت",
  description:
    "Learn who we are at El Amal Market (الأمل ماركت), our benefits, what we offer, and how to contact our support team.",
};

export default function AboutPage() {
  return <AboutClient />;
}
