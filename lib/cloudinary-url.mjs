// Splits CLOUDINARY_URL (cloudinary://<key>:<secret>@<cloud name>) into parts.
// Returns empty strings when it is missing or malformed.
export function parseCloudinaryUrl(value) {
  const [, apiKey = "", apiSecret = "", cloudName = ""] =
    /^cloudinary:\/\/(\w+):([\w-]+)@([\w-]+)/.exec(value?.trim() ?? "") || [];
  return { apiKey, apiSecret, cloudName };
}
