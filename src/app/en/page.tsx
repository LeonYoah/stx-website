import React from "react";
import type { Metadata } from "next";
import { HOME_COPY } from "@/lib/home-copy";
import { HomePageContent } from "@/components/home/HomePageContent";
import Oneko from "@/components/oneko";

export const metadata: Metadata = {
  title: HOME_COPY.en.metaTitle,
  description: HOME_COPY.en.metaDescription,
};

export default function EnglishHomePage() {
  return (
    <>
      <HomePageContent locale="en" />
      <Oneko skin="blue-frost" meow={false} zIndex={45} />
    </>
  );
}
