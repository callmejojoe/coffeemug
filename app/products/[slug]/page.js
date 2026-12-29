import { Suspense } from "react";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import BackToTop from "@/components/BackToTop";
import Footer from "@/components/Footer";
import { ArrowLeftIcon } from "@/components/Icons";
import { ProductPageSkeleton } from "@/components/LoadingSkeletons";
import Navbar from "@/components/Navbar";
import ProductDetailView from "@/components/ProductDetailView";
import {
  getAvailableProducts,
  getProductBySlug,
  getRenamedSlug,
  getRelatedProducts,
} from "@/lib/queries";
import { getShareImage } from "@/lib/images";
import { productJsonLd } from "@/lib/product-json-ld";
import { getStoreSettings } from "@/lib/settings";
import styles from "./page.module.css";

// The build fails if there are no slugs to prerender, so an empty catalog uses
// this one. No listing can have it, because slugs never contain underscores.
const PLACEHOLDER_SLUG = "__placeholder__";

export async function generateStaticParams() {
  const products = await getAvailableProducts();
  if (products.length === 0) return [{ slug: PLACEHOLDER_SLUG }];
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return {
      title: "Listing Not Found",
    };
  }

  const { storeName } = await getStoreSettings();
  const description =
    product.description ||
    "View listing details and order directly via WhatsApp.";
  const cover = product.images[0];

  return {
    title: product.title,
    description,
    openGraph: {
      type: "website",
      siteName: storeName,
      title: product.title,
      description,
      url: `/products/${slug}`,
      images: cover ? getShareImage(cover) : "/opengraph-image",
    },
  };
}

async function ProductContent({ params }) {
  const { slug } = await params;
  if (slug === PLACEHOLDER_SLUG) notFound();

  const product = await getProductBySlug(slug);

  if (!product) {
    const currentSlug = await getRenamedSlug(slug);
    if (currentSlug) permanentRedirect(`/products/${currentSlug}`);
    notFound();
  }

  const [relatedProducts, { storeName }] = await Promise.all([
    getRelatedProducts(product),
    getStoreSettings(),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          // Escaped so that a title can't close the script tag.
          __html: JSON.stringify(productJsonLd(product, storeName)).replace(
            /</g,
            "\\u003c"
          ),
        }}
      />
      <ProductDetailView product={product} relatedProducts={relatedProducts} />
    </>
  );
}

export default function ProductPage({ params }) {
  return (
    <div className={styles.page}>
      <Navbar variant="subpage" />

      <div className={styles.breadcrumbRow}>
        <Link href="/" className={styles.backLink}>
          <ArrowLeftIcon size={16} />
          <span>All listings</span>
        </Link>
      </div>

      <Suspense fallback={<ProductPageSkeleton />}>
        <ProductContent params={params} />
      </Suspense>

      <Footer />

      <BackToTop />
    </div>
  );
}
