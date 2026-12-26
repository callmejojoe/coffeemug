import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { getRenamedSlug } from "@/lib/queries";

function notFound(url) {
  url.pathname = "/listing-not-found"; // no such page, so app/not-found.js
  return NextResponse.rewrite(url);
}

// A page that has started streaming can't change its status any more, so whether
// a listing exists is settled here: a real 404 for missing ones and a real
// redirect for renamed ones.
export async function proxy(request) {
  const url = request.nextUrl.clone();
  try {
    const slug = decodeURIComponent(url.pathname.split("/")[2]);
    const [product] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.slug, slug), ne(products.status, "draft")))
      .limit(1);
    if (product) return NextResponse.next();

    const currentSlug = await getRenamedSlug(slug);
    if (currentSlug) {
      url.pathname = `/products/${currentSlug}`;
      const response = NextResponse.redirect(url, 308);
      // A later rename or a reused URL has to be able to change this.
      response.headers.set("Cache-Control", "no-store");
      return response;
    }

    return notFound(url);
  } catch (error) {
    if (error instanceof URIError) return notFound(url); // e.g. /products/%E0
    // The page does the same check, only without the status code.
    console.error("Could not look up a listing", error);
    return NextResponse.next();
  }
}

export const config = {
  matcher: [
    {
      source: "/products/:slug",
      // Page loads only. Links followed inside the site are left to the page.
      missing: [
        { type: "header", key: "rsc" },
        { type: "header", key: "next-router-prefetch" },
      ],
    },
  ],
};
