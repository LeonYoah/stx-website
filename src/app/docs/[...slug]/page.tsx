import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllDocSlugs, getCompiledDoc } from "@/lib/docs";
import { DocArticleView } from "@/components/docs/DocArticleView";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllDocSlugs("zh").map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = await getCompiledDoc("zh", slug);
  if (!doc) return { title: "未找到文档" };
  return {
    title: doc.title,
    description: doc.description,
  };
}

export default async function ZhDocPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const doc = await getCompiledDoc("zh", slug);
  if (!doc) notFound();
  return <DocArticleView doc={doc} />;
}
