import { siteOrigin } from "./site";
import { CURRENCY } from "./store-config.mjs";

// What search engines need to show a listing's price, photo, and availability.
// See https://schema.org/Product
export function productJsonLd(product, storeName) {
  const origin = siteOrigin();
  const url = `${origin}/products/${encodeURIComponent(product.slug)}`;
  const { variants = [] } = product;
  const isAvailable = product.status === "available" && product.stock > 0;

  const prices = variants.map((variant) => variant.priceMinor);
  const price = (minor) => (minor / 100).toFixed(2);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description || undefined,
    image: product.images.map((image) => new URL(image.url, origin).href),
    url,
    offers: {
      ...(variants.length > 0
        ? {
            "@type": "AggregateOffer",
            lowPrice: price(Math.min(...prices)),
            highPrice: price(Math.max(...prices)),
            offerCount: variants.length,
          }
        : { "@type": "Offer", price: price(product.priceMinor) }),
      url,
      priceCurrency: CURRENCY,
      availability: `https://schema.org/${isAvailable ? "InStock" : "SoldOut"}`,
      seller: { "@type": "Organization", name: storeName },
    },
  };
}
