import { prisma } from "../../lib/prisma.js";

/** A current offer: its words, and the shop page with its products (after the # of the shop's address). */
export type Offer = { title: string; path: string };

const askedEnglish = /\b(promotions?|promos?|discounts?|sales?|offers|special (offer|price))\b/i;
const askedKhmer = /ប្រូម៉ូសិន|បញ្ចុះតម្លៃ/;
// Questions about a code, or a problem, keep their own answers.
const somethingElse = /\b(codes?|coupons?|vouchers?|not working|refund|wrong|problem)\b|កូដ/i;

/** Whether the customer wants to see what is on promotion. */
export const asksForOffers = (question: string) =>
  (askedEnglish.test(question) || askedKhmer.test(question)) && !somethingElse.test(question);

/**
 * The answer to "what is on promotion?": the offers on the shop's home page, each with the section it opens. Null
 * when the question is about something else or there is no offer, so the usual answers take over. No AI is used.
 */
export async function offerAnswer(question: string) {
  if (!asksForOffers(question)) return null;
  const slides = await prisma.shopSlide.findMany({
    where: { active: true },
    orderBy: { id: "desc" },
    take: 5,
    select: { label: true, title: true, section: true },
  });
  if (!slides.length) return null;
  const offers: Offer[] = slides.map((slide) => ({
    title: [slide.label, slide.title].filter(Boolean).join(": "),
    path: slide.section ? `shop/${slide.section}` : "shop",
  }));
  const reply = /[ក-៿]/.test(question)
    ? "នេះជាប្រូម៉ូសិនបច្ចុប្បន្នរបស់យើង។ សូមចុចលីងដើម្បីមើលផលិតផល។ បើអ្នកមានកូដបញ្ចុះតម្លៃ សូមបញ្ចូលនៅក្នុងកន្ត្រកទំនិញ។"
    : "Here are our current offers. Open one to see the products. Have a promo code? Type it in your bag.";
  return { reply, offers };
}
