"use client";

import { useRef } from "react";
import { discardUploadsAction } from "@/app/admin/actions";

// Remembers what was uploaded in a form. Call clean() once the form is saved or
// cancelled, and the uploads that didn't end up being used are deleted.
export function useUploads() {
  const urls = useRef([]);

  return {
    track(url) {
      urls.current.push(url);
    },
    clean() {
      const uploaded = urls.current;
      urls.current = [];
      if (uploaded.length > 0) discardUploadsAction(uploaded).catch(() => {});
    },
  };
}
