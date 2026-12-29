import { getAvailableProducts } from "@/lib/queries";
import { siteOrigin } from "@/lib/site";

export default async function sitemap() {
  const origin = siteOrigin();
  const products = await getAvailableProducts();

  return [
    { url: origin },
    { url: `${origin}/faq` },
    { url: `${origin}/privacy` },
    ...products.map((product) => ({
      url: `${origin}/products/${encodeURIComponent(product.slug)}`,
    })),
  ];
}
