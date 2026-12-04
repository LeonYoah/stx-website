import React from "react";
import type { Metadata } from "next";
import { HOME_COPY } from "@/lib/home-copy";
import { HomePageContent } from "@/components/home/HomePageContent";

export const metadata: Metadata = {
  title: HOME_COPY.zh.metaTitle,
  description: HOME_COPY.zh.metaDescription,
};

export default function HomePage() {
  return <HomePageContent locale="zh" />;
}
