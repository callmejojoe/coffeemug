import { UNLIMITED_STOCK } from "./constants";

export function buildFaqItems({ storeName, bio, deliveryInfo, contactUrl }) {
  return [
    {
      id: "what-is-this-store",
      question: `What is ${storeName}?`,
      answer:
        bio ||
        `${storeName} is an online store with goods and services available for direct order.`,
    },
    {
      id: "how-to-order",
      question: "How do I place an order?",
      answer:
        "Browse the listings on the home page, open any item or add several to your cart, and tap Order now. Your order is saved with an order code, then WhatsApp opens with the details already filled in.",
    },
    {
      id: "why-whatsapp",
      question: "Why does Order now send me to WhatsApp?",
      answer:
        "Orders are confirmed personally over WhatsApp so we can verify availability, discuss service details or delivery notes, and arrange payment directly.",
    },
    deliveryInfo && {
      id: "delivery",
      question: "How does delivery work?",
      answer: deliveryInfo,
    },
    {
      id: "cart-storage",
      question: "Where is my cart saved?",
      answer:
        "Your cart is stored on your own device. No account or sign-in is required, though clearing your browser data will clear your saved cart.",
    },
    {
      id: "stock-numbers",
      question: "Why do some listings show stock counts while others do not?",
      answer: `Limited items display remaining stock whenever fewer than ${UNLIMITED_STOCK.toLocaleString(
        "en-NG"
      )} units are available. Ongoing services or high-capacity offerings hide the stock counter to keep cards clean.`,
    },
    contactUrl && {
      id: "contact",
      question: "How can I reach out with custom requests or questions?",
      answer:
        "Use the Connect link in the footer to visit the contact page.",
    },
  ].filter(Boolean);
}
