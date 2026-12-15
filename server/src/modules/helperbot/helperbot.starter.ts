import type { BotAnswerInput } from "./helperbot.schema.js";

/**
 * Answers for what shop customers most often ask, and for the usual problems. Staff can add them with one
 * button and then change them. They state only what the shop really does (see the Business guide) and never
 * promise a time or a price. Problems (alertOwner) also reach the owner, so a person finishes the job.
 *
 * Order matters: when two answers match equally, the older one wins, so problems come first.
 * Words of 3 letters or fewer match whole words only. {phone}, {address}, {email} and {shop} come from Settings.
 */
const english: BotAnswerInput[] = [
  // Problems: answer, then tell the owner.
  {
    keywords:
      "refund, money back, return, exchange, wrong item, wrong size, wrong color, damaged, broken, defect, not as described, not what i ordered",
    answer:
      'I am sorry about that. To ask for a refund: sign in, open My orders, find your order and press "Ask for a refund", then tell us what went wrong. We check it and reply there. I have also told the owner, so you will get a message here too. If you have your order number (like SO-00012), please send it.',
    active: true,
    alertOwner: true,
  },
  {
    keywords:
      "i paid, already paid, have paid, paid but, payment not, not confirmed, transaction, receipt, paid already",
    answer:
      'Thank you. After you press "I have paid" and give the transaction number, we check the payment and mark your order as paid. I have told the owner to check yours now. If you have not given the transaction number yet, open My orders and do that, or send it here with your order number.',
    active: true,
    alertOwner: true,
  },
  {
    keywords: "cancel, change my order, change order, wrong address, change address, change phone, change my address",
    answer:
      "I have told the owner. We will check if your order can still be changed and reply here soon. Please send your order number (like SO-00012) and what you want to change.",
    active: true,
    alertOwner: true,
  },
  {
    keywords:
      "where is my order, order status, track, tracking, not arrived, not received, late delivery, delivery late, delayed, still waiting, no call",
    answer:
      "You can see your order and its status in My orders (sign in on the website or in the app). I have also told the owner to check on yours and reply here. If you have your order number (like SO-00012), please send it.",
    active: true,
    alertOwner: true,
  },
  {
    keywords:
      "forgot password, forget password, reset password, cannot sign in, can't sign in, cannot login, can't login, login problem, password",
    answer:
      "Sorry, we cannot reset passwords automatically yet. I have told the owner. Please send the phone number or email you signed up with, and we will help you get back in.",
    active: true,
    alertOwner: true,
  },
  {
    keywords:
      "promo not working, code not working, coupon not working, code invalid, code expired, promo expired, discount not working, voucher not working",
    answer:
      "Sorry about that. Please check: the spelling of the code, its dates, and the minimum order it needs. You must be signed in to use a promo code. I have also told the owner to look at it. Please send the code you tried.",
    active: true,
    alertOwner: true,
  },

  // Questions: answer only.
  {
    keywords: "delivery, deliver, shipping, ship, how long, when will, arrive, send to my",
    answer:
      "After you order, we call you to arrange delivery. How long it takes and the fee depend on your area. Tell us your area and we will confirm.",
    active: true,
    alertOwner: false,
  },
  {
    keywords: "payment, pay, khqr, aba, bank, cash on delivery, cod, transfer, how to pay",
    answer:
      'You can pay by cash on delivery, by KHQR (scan the QR in any banking app), or by bank transfer. After you order, the payment details are on your order in My orders. For KHQR and bank transfer, press "I have paid" and enter the transaction number so we can confirm.',
    active: true,
    alertOwner: false,
  },
  {
    keywords: "promo, coupon, voucher, discount, sale",
    answer:
      "Sign in, add products to your bag, type your promo code in the Promo code box and press Apply. The discount shows right away. Our latest offers are on the home page of the shop.",
    active: true,
    alertOwner: false,
  },
  {
    keywords: "how to order, how do i order, how can i order, how to buy, how to purchase, place an order",
    answer:
      "1. Sign in or create an account. 2. Add products to your bag. 3. Open your bag and enter your delivery details. 4. Choose how to pay and place your order. We will call you to arrange delivery.",
    active: true,
    alertOwner: false,
  },
  {
    keywords: "address, location, where are you, phone number, contact, opening hours, hours",
    answer: "You can reach us on {phone}. Our address: {address}. You can also write to us right here.",
    active: true,
    alertOwner: false,
  },
  {
    keywords: "thank you, thanks, thank u, okay thanks",
    answer: "You are welcome! Message us any time.",
    active: true,
    alertOwner: false,
  },
  {
    keywords: "hello, hi, hey, good morning, good afternoon, good evening",
    answer:
      "Hello! You can ask me about delivery, payment, promo codes, refunds or your order. If I cannot help, the owner will reply here.",
    active: true,
    alertOwner: false,
  },
];

/**
 * Khmer words people may write, added to each answer's English words. Keyed by the answer's first English word.
 * Khmer has no spaces between words, so these match anywhere in a message. Please have a Khmer speaker check them.
 */
const khmer: Record<string, string> = {
  refund: "សងប្រាក់, សងលុយ, ទំនិញខូច, ខូច, ខុសទំនិញ, ខុសទំហំ, ប្តូរទំនិញ, ត្រឡប់ទំនិញ",
  "i paid": "បានបង់, បង់ប្រាក់រួច, បង់រួច, មិនទាន់បញ្ជាក់, លេខប្រតិបត្តិការ, បង្កាន់ដៃ",
  cancel: "បោះបង់, លុបការកម្មង់, ប្តូរការកម្មង់, ប្តូរអាសយដ្ឋាន, ប្តូរលេខទូរស័ព្ទ",
  "where is my order": "ទំនិញនៅឯណា, កម្មង់នៅឯណា, មិនទាន់ដល់, មិនទាន់ទទួល, យឺត, តាមដាន, ស្ថានភាពការកម្មង់",
  "forgot password": "ភ្លេចពាក្យសម្ងាត់, ពាក្យសម្ងាត់, ចូលមិនបាន, ចូលគណនីមិនបាន",
  "promo not working": "កូដមិនដំណើរការ, កូដប្រើមិនបាន, កូដផុតកំណត់, កូដមិនត្រឹមត្រូវ",
  delivery: "ដឹកជញ្ជូន, ការដឹក, ថ្លៃដឹក, ដឹកទៅ, ប៉ុន្មានថ្ងៃ, ពេលណាដល់",
  payment: "បង់ប្រាក់, ទូទាត់, ទូទាត់ប្រាក់, របៀបបង់, ផ្ទេរប្រាក់, បង់ពេលទទួល",
  promo: "កូដបញ្ចុះតម្លៃ, បញ្ចុះតម្លៃ, ប្រូម៉ូសិន, កូប៉ុង, របៀបប្រើកូដ",
  "how to order": "របៀបកម្មង់, កម្មង់យ៉ាងម៉េច, កម្មង់ម៉េច, ទិញយ៉ាងម៉េច, របៀបទិញ",
  address: "ទំនាក់ទំនង, លេខទូរស័ព្ទ, អាសយដ្ឋាន, ហាងនៅឯណា, ម៉ោងបើក",
  "thank you": "អរគុណ, សូមអរគុណ",
  hello: "សួស្តី, ជំរាបសួរ, សួរស្តី",
};

export const starterAnswers: BotAnswerInput[] = english.map((answer) => {
  const first = answer.keywords.split(",")[0].trim();
  return { ...answer, keywords: khmer[first] ? `${answer.keywords}, ${khmer[first]}` : answer.keywords };
});
