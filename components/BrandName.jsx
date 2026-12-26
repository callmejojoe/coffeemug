import styles from "./BrandName.module.css";

// Outlines the first word of the name: "Coffee|Mug", "Ada's |Kitchen".
// A single plain word has nothing to split, so it stays solid.
export default function BrandName({ name }) {
  const [, first, rest] = name.match(/^(\S+\s+|.+?[a-z](?=[A-Z]))(.+)$/) || [];
  if (!rest) return name;

  return (
    <>
      <span className={styles.outline}>{first}</span>
      {rest}
    </>
  );
}
