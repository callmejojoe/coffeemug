import { randomInt } from "node:crypto";
import { orders } from "@/db/schema";

// No 0/O or 1/I/L, so a code can be read aloud or retyped without mistakes.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function createOrderCode() {
  let code = "ORD-";
  for (let i = 0; i < 6; i += 1) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

// Saves an order under a new code, and returns the code.
export async function insertOrder(tx, values) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const [saved] = await tx
      .insert(orders)
      .values({ ...values, orderCode: createOrderCode() })
      .onConflictDoNothing({ target: orders.orderCode })
      .returning({ orderCode: orders.orderCode });
    if (saved) return saved.orderCode;
  }
  throw new Error("Could not generate a unique order code");
}
