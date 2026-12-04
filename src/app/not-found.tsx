import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found-shell">
      <div className="not-found-content">
        <div className="not-found-row">
          <h1>404</h1>
          <div className="not-found-divider" aria-hidden="true" />
          <p>找不到你访问的页面 · Page not found</p>
        </div>
        <div className="not-found-links">
          <Link href="/">返回首页</Link>
          <Link href="/docs">中文文档</Link>
          <Link href="/en">English Home</Link>
          <Link href="/en/docs">English Docs</Link>
        </div>
      </div>
    </main>
  );
}
