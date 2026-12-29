import { parseCloudinaryUrl } from "./lib/cloudinary-url.mjs";

const { apiKey, cloudName } = parseCloudinaryUrl(process.env.CLOUDINARY_URL);

// Sent with every response.
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Sent to the browser for the upload widget. Never add the API secret here.
  env: {
    NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: cloudName,
    NEXT_PUBLIC_CLOUDINARY_API_KEY: apiKey,
  },
  headers: () => [{ source: "/:path*", headers: SECURITY_HEADERS }],
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Cloudinary does the resizing. Few sizes, because each one that is used
    // counts towards its free quota.
    loader: "custom",
    loaderFile: "./lib/image-loader.js",
    imageSizes: [96, 192, 384],
    deviceSizes: [640, 960, 1600],
  },
};

export default nextConfig;
