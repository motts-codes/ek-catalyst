// Upload date, length and title of each YouTube video the site embeds, read from YouTube on
// 3 Dec 2026 for the VideoObject markup (components/seo/video-schema). Add a row when a video is
// added to a page; a video without a row simply gets no markup.
export interface VideoMeta {
  uploadDate: string;
  seconds: number;
  title: string;
}

export const VIDEO_META: Record<string, VideoMeta> = {
  // "How to assemble a wall cabinet" (the RTA explainer's timeline clip), read 1 Jan 2027.
  LrShEET4g20: {
    uploadDate: '2025-10-15T12:33:37-07:00',
    seconds: 307,
    title: 'How to Assemble a Wall Cabinet Step by Step | Express Kitchens',
  },
  oRZQGo_oiXQ: {
    uploadDate: '2024-04-10T05:12:17-07:00',
    seconds: 444,
    title: 'How to Assemble a Base Cabinet Step by Step | Express Kitchens',
  },
  'j1ei-ATu1K8': {
    uploadDate: '2024-04-10T05:17:57-07:00',
    seconds: 401,
    title: 'How to Assemble a Lazy Susan Corner Base Cabinet Step by Step | Express Kitchens',
  },
  o71kDMds1bc: {
    uploadDate: '2024-04-10T05:12:21-07:00',
    seconds: 178,
    title: 'How to Assemble a Diagonal Corner Wall Cabinet Step by Step | Express Kitchens',
  },
  crG_DNcWGwo: {
    uploadDate: '2024-04-10T05:12:23-07:00',
    seconds: 421,
    title: 'How to Assemble Tall Utility Cabinets Step by Step | Express Kitchens',
  },
  B7GI2iuq18E: {
    uploadDate: '2024-04-10T05:04:44-07:00',
    seconds: 321,
    title: 'How to Assemble a Blind Base Cabinet Step by Step | Express Kitchens',
  },
  'tYEPnjp9-w8': {
    uploadDate: '2022-09-28T11:50:56-07:00',
    seconds: 141,
    title: 'How to Install Roll-Out Trays in Cabinetry Step by Step | Express Kitchens',
  },
  MwfIgOi_SZc: {
    uploadDate: '2026-06-18T09:46:56-07:00',
    seconds: 432,
    title: 'How to Assemble a Double Hanging Closet Unit | DHW24, DHW30 & DHW36 | Express Kitchens',
  },
  mDC1TannblY: {
    uploadDate: '2026-06-19T05:56:14-07:00',
    seconds: 441,
    title:
      'How to Assemble a Tall Hanging Closet Unit | THW18, THW24, THW30 & THW36 | Express Kitchens',
  },
  '8I0a2RgOXbw': {
    uploadDate: '2026-08-26T12:13:59-07:00',
    seconds: 735,
    title:
      'How to Assemble an Express Kitchens Low Hanging Closet Unit | LHW18, LHW24, LHW30 & LHW36',
  },
  vch7U07131c: {
    uploadDate: '2026-06-23T10:54:10-07:00',
    seconds: 421,
    title: 'How to Assemble an Express Kitchens Tower Closet Unit | TW18, TW24 & TW30',
  },
  OiWm6wUUNVk: {
    uploadDate: '2020-09-23T09:43:03-07:00',
    seconds: 117,
    title: 'Happy Customer Lisa McAndrews from Madison, CT',
  },
  mmx59J3k_yA: {
    uploadDate: '2020-08-11T04:30:19-07:00',
    seconds: 133,
    title: 'Happy Customer Karen & Gene Ballone from Stratford, CT',
  },
  Z5GYxli0jCU: {
    uploadDate: '2020-03-02T11:57:41-08:00',
    seconds: 133,
    title: 'Video Testimonial of Happy Customer Patrick Lacovino from Waterbury, CT',
  },
  FTHO4LIvgEU: {
    uploadDate: '2019-09-19T09:49:08-07:00',
    seconds: 133,
    title: "Express Kitchens' Happy Customer Rui Carvalho from New Hartford, CT",
  },
  IvTY7_4KPQw: {
    uploadDate: '2019-08-21T08:30:29-07:00',
    seconds: 143,
    title: 'Oksana Chernata, Stratford, Connecticut',
  },
  QJ_7iOLzNFI: {
    uploadDate: '2014-12-02T06:51:19-08:00',
    seconds: 58,
    title: 'Irene & Steve Dacosta from Newington, CT share their Express Kitchens experience!',
  },
  lVNoZ8CWOO0: {
    uploadDate: '2014-09-11T06:09:46-07:00',
    seconds: 41,
    title: 'The Dacid & Kathy Sokolowski from Danbury, CT share their Express Kitchens experience!',
  },
  '4JU0mLgvrN4': {
    uploadDate: '2014-08-26T05:16:53-07:00',
    seconds: 25,
    title: 'Bill & Judy Zimmerman share their Express Kitchens experience!',
  },
  Rmlrs6jq_Dw: {
    uploadDate: '2015-04-17T04:38:55-07:00',
    seconds: 58,
    title: 'Dawyn Cloud-Alter from Bethlehem, CT shares her Express Kitchens experience!',
  },
  jcdyZ02oB44: {
    uploadDate: '2016-06-14T04:31:27-07:00',
    seconds: 74,
    title: 'Tina Weldon from Seymour, CT Shares Her Express Kitchens Experience!',
  },
  SrZKgMT9pLk: {
    uploadDate: '2015-11-17T10:09:56-08:00',
    seconds: 76,
    title: 'Alexandria Wong from Shelton, CT shares her Express Kitchens experience!',
  },
  wtitI8FFKUY: {
    uploadDate: '2016-02-16T14:25:51-08:00',
    seconds: 45,
    title: 'Carmelo Longo from Terryville, CT shares his Express Kitchens experience!',
  },
  SCb0RsnUQKI: {
    uploadDate: '2020-01-08T08:37:11-08:00',
    seconds: 133,
    title: 'Video Testimonial of Customer Suzanne Bennett',
  },
  'vmdyG-5bVnU': {
    uploadDate: '2016-11-29T04:37:33-08:00',
    seconds: 74,
    title: 'Karen shares her Express Kitchen Experience!',
  },
  uCXCiFqh_XQ: {
    uploadDate: '2016-12-01T04:29:22-08:00',
    seconds: 58,
    title: 'Patricio share his Express Kitchen Experience!',
  },
  '8_nWdtEefNU': {
    uploadDate: '2015-10-28T09:09:21-07:00',
    seconds: 68,
    title: 'Alliant Properties share their Express Kitchens experience!',
  },
  YbtxFCtUurY: {
    uploadDate: '2020-03-14T12:22:58-07:00',
    seconds: 63,
    title: 'First Customers in Express Kitchens Peabody Showroom',
  },
  ul0WzjxQVHo: {
    uploadDate: '2017-02-03T04:49:37-08:00',
    seconds: 38,
    title: 'Video Testimonial of our Happy Client!!',
  },
  D4_T6gGPvxs: {
    uploadDate: '2016-12-03T05:06:20-08:00',
    seconds: 93,
    title: 'Another Happy Client shares his Express Kitchen Experience!!',
  },
  '0y_GymgqACs': {
    uploadDate: '2017-02-04T05:53:34-08:00',
    seconds: 66,
    title: 'Check out our Client Testimonial!!',
  },
  '3DQu5M7qalk': {
    uploadDate: '2016-11-28T05:06:36-08:00',
    seconds: 56,
    title: "Check out our client's testimonial!",
  },
  f0Gr4r2bu5k: {
    uploadDate: '2023-11-02T13:29:39-07:00',
    seconds: 50,
    title:
      'Happy customer 🔥✨🎁 | New Kitchen Cabinets | Express Kitchens #kitchencabinets #colorfulkitchen',
  },
};

// Videos the site hosts itself or embeds from Vimeo, keyed by the path or player URL the page
// uses. Length from ffprobe; the date is when the clip was published on this site (the file's
// first commit) or, for Vimeo, the upload date its oEmbed record gives.
export const HOSTED_VIDEO_META: Record<string, VideoMeta> = {
  '/images/home/story/heritage-ad.mp4': {
    uploadDate: '2026-10-25',
    seconds: 30,
    title: 'Express Kitchens: 110 years of craft',
  },
  '/images/home/samples/sample-wheel-marble-v8.mp4': {
    uploadDate: '2026-12-08',
    seconds: 10,
    title: 'Door and countertop samples, turning on the sample wheel',
  },
  'https://player.vimeo.com/video/949136890': {
    uploadDate: '2024-05-22',
    seconds: 53,
    title: 'Happiness is crafted | Express Kitchens',
  },
};
