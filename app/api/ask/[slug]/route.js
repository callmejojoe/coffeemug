import { NextResponse } from "next/server";
import { getProductBySlug } from "@/lib/queries";
import { getAllSettings } from "@/lib/settings";
import { siteOrigin } from "@/lib/site";
import { buildWhatsAppQuestionUrl } from "@/lib/whatsapp";

// Opens WhatsApp with a question about one listing. A redirect, because putting
// the link in the page would show the number to everyone who opens it.
export async function GET(request, { params }) {
  const { slug } = await params;
  const [product, { storeName, whatsappNumber }] = await Promise.all([
    getProductBySlug(slug),
    getAllSettings(),
  ]);

  const url =
    product && whatsappNumber
      ? buildWhatsAppQuestionUrl({
          number: whatsappNumber,
          storeName,
          product,
          siteOrigin: siteOrigin(request.url),
        })
      : new URL("/", siteOrigin(request.url));

  return NextResponse.redirect(url, {
    status: 302,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}
