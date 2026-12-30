import assert from "node:assert/strict";
import { test } from "node:test";
import { findUnusedAssets, parseStoreAsset } from "../lib/cloudinary-assets.js";
import { appIconUrl, imageUrlError, sizedImageUrl } from "../lib/images.js";

const host = "https://res.cloudinary.com/mine/image/upload";
const uploaded = `${host}/f_auto,q_auto,c_limit,w_1600/v12/store/abc.jpg`;

test("only this store's own uploads can be deleted", () => {
  const asset = { type: "image", publicId: "store/abc" };
  assert.deepEqual(parseStoreAsset(uploaded, "mine"), asset);
  assert.deepEqual(parseStoreAsset(`${host}/v12/store/abc.jpg`, "mine"), asset);

  for (const url of [
    uploaded.replace("/mine/", "/someone-else/"),
    `${host}/v12/logos/abc.jpg`,
    `${host}/v12/other/store/abc.jpg`,
    `${host}/v12/store/more/abc.jpg`,
    "https://example.com/v12/store/abc.jpg",
    "/slides/slide-1.svg",
    "",
    null,
  ]) {
    assert.equal(parseStoreAsset(url, "mine"), null, String(url));
  }
  assert.equal(parseStoreAsset(uploaded, ""), null);
});

test("an image that is still shown somewhere is kept, whatever its size", () => {
  const icon = `${host}/f_png,c_fit,w_96,h_96/v12/store/abc.jpg`;
  assert.deepEqual(findUnusedAssets([uploaded], [icon], "mine"), []);
  assert.equal(
    findUnusedAssets([uploaded, icon], ["/a.png"], "mine").length,
    1
  );
});

test("Cloudinary images are asked for at the size shown", () => {
  const small = `${host}/f_auto,q_auto,c_limit,w_384/v12/store/abc.jpg`;
  assert.equal(sizedImageUrl(uploaded, 384), small);
  assert.equal(sizedImageUrl(`${host}/v12/store/abc.jpg`, 384), small);
  // Other hosts, custom crops, and signed links are left as they are.
  assert.equal(sizedImageUrl("https://example.com/a.jpg", 384), null);
  assert.equal(sizedImageUrl(`${host}/c_crop,w_50/v12/a.jpg`, 384), null);
  assert.equal(sizedImageUrl(`${host}/s--abc--/v12/a.jpg`, 384), null);
});

test("home screen icons are made from the original favicon", () => {
  const favicon = `${host}/f_png,c_fit,w_96,h_96/v12/store/abc.png`;
  assert.equal(
    appIconUrl(favicon, 192),
    `${host}/c_fit,w_192,h_192/c_pad,w_192,h_192,b_transparent,f_png/v12/store/abc.png`
  );
  assert.equal(
    appIconUrl(favicon, 512, { background: "#eae8e4", scale: 0.8 }),
    `${host}/c_fit,w_410,h_410/c_pad,w_512,h_512,b_rgb:eae8e4,f_png/v12/store/abc.png`
  );
  // No favicon, or one on another host.
  assert.equal(appIconUrl("", 192), null);
  assert.equal(appIconUrl("https://example.com/a.png", 192), null);
});

test("http:// images are refused with a reason", () => {
  assert.match(imageUrlError("http://example.com/a.jpg"), /https/);
  assert.ok(imageUrlError("not a link"));
  assert.ok(imageUrlError("//example.com/a.jpg"));
  assert.equal(imageUrlError("https://example.com/a.jpg"), null);
  assert.equal(imageUrlError("/slides/slide-1.svg"), null);
});
