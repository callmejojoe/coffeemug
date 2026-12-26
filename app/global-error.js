"use client";

import ErrorPage from "./error";
import "./globals.css";

// Replaces the whole page, layout included, when the layout itself fails.
export default function GlobalError({ retry }) {
  return (
    <html lang="en">
      <body>
        <title>Something went wrong</title>
        <ErrorPage retry={retry} />
      </body>
    </html>
  );
}
