"use client";

import Image from "next/image";
import { MugIcon } from "./Icons";
import { useSettings } from "./SettingsProvider";
import styles from "./StoreLogo.module.css";

// Fills the round avatar it is placed in.
export default function StoreLogo({ iconSize = 22 }) {
  const { logoUrl } = useSettings();
  if (!logoUrl) return <MugIcon size={iconSize} />;

  return (
    <Image
      src={logoUrl}
      alt=""
      width={96}
      height={96}
      className={styles.logo}
    />
  );
}
