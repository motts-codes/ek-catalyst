// Privacy policy sections, carried over from the live site's policy (legal text is kept as the
// business wrote it, lightly tidied). Terms of use drafted by Arun on 20 Dec 2026 from EK's
// published policies; the `// review:` notes mark points EK or counsel still has to confirm.

export interface LegalSection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  /** Paragraphs that follow the bullet list. */
  after?: string[];
}

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: 'collection',
    title: 'Information collection',
    paragraphs: [
      'We may collect personal information that you voluntarily provide when you submit a web form, respond to an advertisement, visit a store, make a purchase, register an account, begin a checkout, interact with us on social media or contact us. This may include:',
    ],
    bullets: [
      'Your name',
      'Email address',
      'Phone number',
      'Address',
      'Any other information you choose to provide',
    ],
  },
  {
    id: 'tracking',
    title: 'Tracking technologies',
    paragraphs: [
      "We may also use tracking technologies to automatically collect certain information about your visit, such as your IP address, browser type, referring and exit pages, and operating system. This is used for analytical purposes to improve the website's performance and your experience. You may choose not to provide certain personal information; some parts of the site may not function properly without it.",
    ],
  },
  {
    id: 'use',
    title: 'Use of information',
    paragraphs: [
      'We use the information we collect to personalize your experience on the website, to improve the website based on your feedback, to develop new products, to contact you about our services or promotions, and to respond to inquiries and customer service requests.',
      'We may also use it to market our products and services to you, including by email and text message subject to your consent, and to send abandoned-cart reminders if you added items to your cart but did not complete checkout. You can opt out of marketing and promotional communications at any time.',
    ],
  },
  {
    id: 'sms',
    title: 'Text messaging terms of service',
    paragraphs: [
      'By providing your mobile number and consenting to receive text messages from Express Kitchens, you agree that we may send you SMS or MMS messages relevant to your support inquiry or contemplated purchase, as well as periodic promotional messages. These terms apply to the Express Kitchens Text Messaging Service:',
    ],
    bullets: [
      'You certify that you are the legal owner of the mobile phone number and agree to tell us if it changes.',
      'You agree to receive up to 4 promotional messages per month.',
      'There is no limit to messages exchanged as part of a conversation you reply to, until the conversation is reasonably concluded.',
      'You may unsubscribe at any time by replying STOP. You may receive a message confirming your opt-out.',
      'Message and data rates may apply.',
      'Express Kitchens is not liable for delayed or undelivered messages. If your communication is urgent and you cannot confirm receipt, please call 860-247-1000.',
      "Data obtained in connection with this service may include your phone number, your carrier's name and the date, time and content of your messages. We may use it to contact you and to provide the products you request.",
      'Your SMS opt-in consent and phone number will not be shared with third parties or affiliates for marketing purposes.',
      'We may change or end the service at any time, with or without notice.',
    ],
  },
  {
    id: 'sms-types',
    title: 'Types of SMS communication',
    paragraphs: [
      'If you have consented to receive text messages, you may receive appointment reminders, follow-up messages, billing inquiries and, where applicable, promotions or offers. For example: "Hello, this is a friendly reminder of your upcoming delivery with [Name] at [Location] on [Date] at [Time]. Reply STOP to opt out of SMS messaging at any time." Message frequency varies by type; you may receive up to 4 SMS messages per month. Text HELP for assistance.',
    ],
  },
  {
    id: 'cookies',
    title: 'Cookie policy',
    paragraphs: [
      'Our website may use cookies and similar tracking technologies to enhance your browsing experience. Cookies are small files stored on your device that help us analyze website traffic and remember your preferences. You can accept or decline cookies through your browser settings; disabling them may affect certain features. Some tracking technologies, such as embedded pixels, may still function even if cookies are disabled.',
    ],
  },
  {
    id: 'third-party',
    title: 'Third-party disclosure',
    paragraphs: [
      'We do not sell or trade your personal information. With your consent we may share certain data to enhance your experience, and we may share personal information as required by law or to provide our services. We may share non-personally identifiable visitor information with trusted third parties for marketing, advertising or other purposes.',
      'When you visit or log in to our website, cookies and similar technologies may be used by our online data partners or vendors to associate these activities with other personal information they or others hold about you, including your email or home address. We, or our service providers, may then send communications and marketing to those addresses.',
    ],
  },
  {
    id: 'security',
    title: 'Data security',
    paragraphs: [
      'We implement reasonable security measures to protect your personal information from unauthorized access, disclosure, alteration or destruction. No method of transmission over the internet or electronic storage is 100% secure, so we cannot guarantee absolute security.',
    ],
  },
  {
    id: 'children',
    title: "Children's privacy",
    paragraphs: [
      'Our website is not intended for individuals under 13. We do not knowingly collect personal information from children without parental consent. If you believe we have inadvertently collected information from a child under 13, please contact us and we will delete it.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    paragraphs: [
      'We may update this policy from time to time. The date at the top of the page shows when it last changed. Questions about it can be sent through the contact page or to 860-247-1000.',
    ],
  },
];

export const TERMS_SECTIONS: LegalSection[] = [
  {
    id: 'who-we-are',
    title: '1. Who we are',
    paragraphs: [
      'This site is run by Express Kitchens Inc., 18 Main Street, Bristol, CT 06010 ("Express Kitchens", "we", "us"). By using the site or placing an order, you agree to these terms.',
      'Questions? Call or text 860-247-1000, any time.',
    ],
  },
  {
    id: 'orders',
    title: '2. Orders and pricing',
    paragraphs: [],
    bullets: [
      "Prices are shown in US dollars and don't include sales tax, which is added at checkout or on your quote.",
      "Your order is accepted when we confirm it. A cart or a quote on its own isn't an accepted order.",
      "A quote stays valid as long as the prices in it don't change.",
      // review (counsel): pricing-error clause.
      "We work to keep prices, product details and stock accurate. If an item is listed at the wrong price or with a wrong description, we may cancel the order or contact you before we process it. If we cancel, we'll refund anything you've paid for that item.",
      'Colors and finishes on screen may look different from the real product. Order door samples to see the finish before you buy.',
      'Some products are sold online only while in stock. Appliances shown online are in-stock items.',
    ],
  },
  {
    id: 'payment',
    title: '3. Payment',
    paragraphs: [],
    bullets: [
      // review (EK): confirm the card list and whether PayPal or others apply at checkout.
      'We accept Visa, Mastercard, American Express and Discover.',
      "Financing is available in our showrooms only, through GreenSky, and is subject to credit approval. It isn't available on online orders or at our Factory Outlet. GreenSky's own terms apply to any financing agreement.",
    ],
  },
  {
    id: 'delivery',
    title: '4. Delivery and pickup',
    paragraphs: [],
    bullets: [
      "Cabinets ship to the 48 contiguous states. Closets ship nationwide. We don't ship cabinets to Alaska or Hawaii.",
      'Windows and appliances are pickup only, from Bristol, CT.',
      "All items are delivered to the ground floor of your premises. You're responsible for moving them from the ground floor to any other level.",
      "In-home delivery, assembly and installation aren't included unless you purchase them.",
      "Express Kitchens isn't responsible for items that are lost, broken or stolen after they've been released from our custody to the shipping carrier.",
      'Damage in transit: note any damage on the delivery receipt and file a claim with the carrier, then call us at 860-247-1000.',
      'Ship times shown on the site are estimates of when an order leaves us. Transit adds about 7 to 10 days.',
    ],
  },
  {
    id: 'installation',
    title: '5. Installation',
    paragraphs: [],
    bullets: [
      "Online orders don't include installation.",
      // review (EK): confirm the installation area.
      'Installation is available on some showroom orders, in Connecticut, under a separate agreement with your Project Manager.',
    ],
  },
  {
    id: 'returns',
    title: '6. Returns',
    paragraphs: [
      'All returns must be authorized by Express Kitchens before they are shipped back.',
      'Returns must be received within 30 days of purchase at 18 Main Street, Bristol, CT 06010.',
      'Items must be in their original, unopened packaging, and a 30% restocking fee applies.',
      "You're responsible for all return shipping charges.",
      "Returned products that are judged unsellable won't receive credit or a refund.",
      "These items can't be returned:",
    ],
    bullets: [
      'Assembled cabinets',
      'RTA cabinets that have been assembled',
      'Decorative hardware (knobs and pulls)',
      'Glass doors or inserts',
      'Moldings, fillers and panels, corbels and brackets, feet, posts and legs, valances, and other cabinet trim and accessories',
      'All special-order items',
    ],
    after: [
      "The restocking fee and return shipping charges don't apply to items damaged in transit. See section 4 for those.",
    ],
  },
  {
    id: 'cancellations',
    title: '7. Cancellations and changes',
    paragraphs: [
      // review (EK): is there a set cancellation window, such as 72 hours?
      'To change or cancel an order, call 860-247-1000 as soon as possible. Once an order has been processed or shipped, changes may not be possible, and the returns terms in section 6 apply.',
    ],
  },
  {
    id: 'warranty',
    title: '8. Warranty',
    paragraphs: [],
    bullets: [
      'Express Kitchens Inc. warrants to the original consumer purchaser only that the cabinets it manufactures or supplies will be free from defects in material and workmanship under normal use and service for one year from the date of purchase. Proof of purchase is required.',
      "The warranty covers cabinets only. It doesn't cover any other products sold by Express Kitchens.",
      'The full warranty terms, including exclusions and limitations, are on our Warranty page and form part of these terms.',
    ],
  },
  {
    id: 'promotions',
    title: '9. Promotions and the price match',
    paragraphs: [],
    bullets: [
      'Each offer is valid only on its stated terms: its dates, minimum spend, qualifying products and where it applies (online, in our showrooms, or both).',
      // review (EK): confirm the combination rule.
      "Unless an offer says otherwise, offers can't be combined, credits can't be exchanged for cash, and one credit applies per kitchen.",
      "Price match: in our showrooms only, on Star cabinets and countertops. Bring a current, written competitor quote of $3,000 or more. We'll beat it, or give you a $500 credit toward your order. The price match isn't valid on online orders, other cabinet lines or product categories, or at our Factory Outlet.",
      'Express Kitchens may change or end any offer at any time. Orders already placed are honored.',
    ],
  },
  {
    id: 'factory-outlet',
    title: '10. The Factory Outlet',
    paragraphs: [
      // review (EK): are clearance items final sale?
      "Our Factory Outlet at 18 Main Street, Bristol, CT is not a showroom. Financing and the price match aren't available there, and clearance items may carry their own terms.",
    ],
  },
  {
    id: 'accounts',
    title: '11. Accounts and trade customers',
    paragraphs: [],
    bullets: [
      "You're responsible for keeping your account login secure and for activity on your account.",
      // review (EK): confirm the trade / tax-exempt proof requirement.
      'For trade or tax-exempt pricing, we may ask for proof of your business and a valid tax-exemption certificate before applying it.',
    ],
  },
  {
    id: 'text-messages',
    title: '12. Text messages',
    paragraphs: [
      'If you agree to receive text messages from us, the text messaging terms in our Privacy Policy apply. Reply STOP at any time to opt out.',
    ],
  },
  {
    id: 'use-of-site',
    title: '13. Use of this site',
    paragraphs: [],
    // review (counsel): whole section.
    bullets: [
      'The content on this site, including text, photos, logos and designs, belongs to Express Kitchens or its licensors. You may not copy or reuse it without our permission.',
      "Don't misuse the site, for example by trying to break its security or by placing orders with false information.",
      "Links to other sites are provided for convenience. We aren't responsible for their content.",
    ],
  },
  {
    id: 'liability',
    title: '14. Limitation of liability',
    paragraphs: [
      // review (counsel): whole section.
      "To the extent the law allows, Express Kitchens isn't liable for indirect, incidental or consequential damages arising from use of this site or from products purchased, and our total liability for any claim is limited to the amount you paid for the product involved. Some states don't allow these limits, so they may not apply to you.",
    ],
  },
  {
    id: 'law',
    title: '15. Governing law',
    paragraphs: [
      // review (counsel): add dispute resolution.
      'These terms are governed by the laws of the State of Connecticut.',
    ],
  },
  {
    id: 'changes',
    title: '16. Changes to these terms',
    paragraphs: [
      'We may update these terms from time to time. The date at the top of this page shows when they last changed. Orders are covered by the terms in place when they were placed.',
    ],
  },
  {
    id: 'contact',
    title: '17. Contact',
    paragraphs: [
      'Express Kitchens Inc., 18 Main Street, Bristol, CT 06010. Call or text 860-247-1000, any time.',
    ],
  },
];
