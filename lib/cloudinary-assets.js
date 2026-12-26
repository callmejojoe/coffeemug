// Which Cloudinary file a URL points to. Kept apart from the network code so it
// can be tested.

// Uploads made by this app, which always go to the "store" folder. Null for
// anything else, so nothing that was only linked to can ever be deleted.
export function parseStoreAsset(url, cloudName) {
  if (!cloudName || typeof url !== "string") return null;
  const match =
    /^https:\/\/res\.cloudinary\.com\/([^/]+)\/(image|video)\/upload\/(?:[^/]+\/)?v\d+\/(store\/[^/?#.]+)(?:\.\w+)?$/.exec(
      url.trim()
    );
  if (!match || match[1] !== cloudName) return null;
  return { type: match[2], publicId: match[3] };
}

const keyOf = (asset) => `${asset.type}:${asset.publicId}`;

// The store's own files among `urls` that nothing in `usedUrls` shows. The same
// file can have several URLs, so files are compared and not the URLs.
export function findUnusedAssets(urls, usedUrls, cloudName) {
  const unused = new Map();
  for (const url of urls) {
    const asset = parseStoreAsset(url, cloudName);
    if (asset) unused.set(keyOf(asset), asset);
  }
  for (const url of usedUrls) {
    const asset = parseStoreAsset(url, cloudName);
    if (asset) unused.delete(keyOf(asset));
  }
  return [...unused.values()];
}
