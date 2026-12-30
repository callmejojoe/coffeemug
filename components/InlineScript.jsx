"use client";

// A script that runs as the page is read, before the first paint. The type keeps
// React from warning about it in the browser, where it has already run. See the
// Next.js guide "preventing flash before hydration".
export default function InlineScript({ html }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
