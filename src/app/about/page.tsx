import React from "react";
import type { Metadata } from "next";
import { AboutClient } from "@/components/about/AboutClient";
import { fetchActiveCategoriesServer } from "@/lib/catalog/queries.server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us — عن الأمل ماركت",
  description:
    "Learn who we are at El Amal Market (الأمل ماركت), our benefits, what we offer across 6 Egyptian supermarket aisles, and how to contact our support team.",
};

export default async function AboutPage() {
  const categories = await fetchActiveCategoriesServer();
  return <AboutClient categories={categories} />;
}
