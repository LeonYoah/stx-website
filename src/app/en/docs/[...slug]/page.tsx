import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllDocSlugs, getCompiledDoc } from "@/lib/docs";
import { DocArticleView } from "@/components/docs/DocArticleView";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllDocSlugs("en").map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = await getCompiledDoc("en", slug);
  if (!doc) return { title: "Not found" };
  return {
    title: doc.title,
    description: doc.description,
  };
}

export default async function EnDocPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const doc = await getCompiledDoc("en", slug);
  if (!doc) notFound();
  return <DocArticleView doc={doc} />;
}
