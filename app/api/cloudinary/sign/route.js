import { NextResponse } from "next/server";
import { signCloudinaryParams } from "@/lib/cloudinary";
import { parseCloudinaryUrl } from "@/lib/cloudinary-url.mjs";
import { isAdmin } from "@/lib/require-admin";

// Cloudinary only accepts an upload carrying a signature made here, so this
// check is what keeps uploads admin-only.
export async function POST(request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const secret = parseCloudinaryUrl(process.env.CLOUDINARY_URL).apiSecret;
  if (!secret) {
    return NextResponse.json(
      { error: "CLOUDINARY_URL is missing or invalid" },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const params = body?.paramsToSign;
  if (!params || typeof params !== "object" || Array.isArray(params)) {
    return NextResponse.json({ error: "Nothing to sign" }, { status: 400 });
  }

  return NextResponse.json({
    signature: signCloudinaryParams(params, secret),
  });
}
