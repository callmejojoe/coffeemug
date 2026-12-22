import Image from "next/image";
import styles from "./page.module.css";
import { db } from "../db";
import { items } from "../db/schema";

async function getItems() {
  "use cache";
  return db.select().from(items);
}

export default async function Home() {
  const list = await getItems();
  return <pre>{JSON.stringify(list, null, 2)}</pre>;
}





