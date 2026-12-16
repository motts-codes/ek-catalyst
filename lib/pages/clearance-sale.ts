// The clearance sets on expresskitchens.com/clearance-sale (copied 16 Dec 2026): EK's own
// titles, descriptions, prices and photos. Each set is one of a kind, sold as is from the Bristol
// factory outlet; the only way to be sure one is still there is to call. Photos live in
// public/images/pages/clearance (the originals downscaled to 2400px).

export interface ClearancePhoto {
  src: string;
  alt: string;
  /** Taller than wide: shown whole inside the frame, over a blurred copy, instead of cropped. */
  portrait?: boolean;
}

export interface ClearanceSet {
  title: string;
  /** One or more photos; more than one becomes a slideshow. */
  images: ClearancePhoto[];
  paragraphs: string[];
  /** Short list under the paragraphs (the vanity combos). */
  bullets?: string[];
  /** "$3,820", "From $199", "$309.99 each". */
  price: string;
  /** What the price covers, when it is more than the cabinets ("with island and countertops"). */
  priceNote?: string;
}

export const CLEARANCE_PHONE = '860-247-1000';
export const CLEARANCE_PHONE_HREF = 'tel:+18602471000';

/** The line under every price on the old page. */
export const CLEARANCE_DISCLAIMER =
  'None of the prices include appliances. Sold as is, no returns, no refunds.';

export const CLEARANCE_SETS: ClearanceSet[] = [
  {
    title: 'Elegant Double-Tone Kitchen with Farmhouse Charm',
    images: [
      {
        src: '/images/pages/clearance/01-double-tone-kitchen-a.webp',
        alt: 'Double-Tone Kitchen, photo 1 of 4',
      },
      {
        src: '/images/pages/clearance/01-double-tone-kitchen-b.webp',
        alt: 'Double-Tone Kitchen, photo 2 of 4',
      },
      {
        src: '/images/pages/clearance/01-double-tone-kitchen-c.webp',
        alt: 'Double-Tone Kitchen, photo 3 of 4',
      },
      {
        src: '/images/pages/clearance/01-double-tone-kitchen-d.webp',
        alt: 'Double-Tone Kitchen, photo 4 of 4',
      },
    ],
    paragraphs: [
      'Traditional kitchen with double-tone cabinetry, combining rich dark brown upper cabinets and cream-colored lower cabinets. Crown molding adds elegance, while the white farmhouse sink provides charm and functionality. A stylish range hood above the stove serves as a focal point, enhancing the classic design.',
      'The kitchen island, adorned with X accents and wood paneling, offers a spacious marble or quartz countertop, perfect for prep and entertaining. Handles and knobs on the cabinets complete the timeless look, making the space both practical and visually appealing.',
    ],
    price: '$13,000',
    priceNote: 'with island and countertops',
  },
  {
    title: 'Elegant L-Shaped Espresso Kitchen with Raised Panel Cabinets',
    images: [
      {
        src: '/images/pages/clearance/02-l-shaped-espresso.webp',
        alt: 'L-Shaped Espresso Kitchen',
      },
    ],
    paragraphs: [
      'Sophisticated L-shaped layout with rich espresso-finished cabinetry that exudes warmth and elegance. The raised panel door style adds a traditional touch, while crown molding along the top of the cabinets elevates the design. Frosted glass cabinets introduce a subtle modern flair and provide stylish display storage.',
      'A light-colored countertop contrasts beautifully with the dark wood, offering a balanced aesthetic and ample workspace. This kitchen effortlessly combines function and style, making it both practical and visually appealing.',
    ],
    price: '$7,000',
  },
  {
    title: 'L-Shaped Kitchen with French Vanilla Accents and Reversed Raised Panels',
    images: [
      {
        src: '/images/pages/clearance/03-french-vanilla.webp',
        alt: 'L-Shaped Kitchen with French Vanilla Accents',
        portrait: true,
      },
    ],
    paragraphs: [
      "This elegant L-shaped kitchen boasts rich espresso cabinetry, accented by French Vanilla countertops that create a perfect contrast. The cabinetry features a reversed raised panel design, adding a refined traditional touch. Crown molding and stack molding along the upper cabinets enhance the kitchen's classic look, while decorative corbels add a touch of architectural flair.",
      'Frosted glass cabinets provide stylish storage, and the tall utility cabinets offer ample space for organizing essentials. This kitchen masterfully blends timeless design elements with modern functionality for a luxurious cooking space.',
    ],
    price: '$9,000',
  },
  {
    title: 'Modern Espresso Shaker-Style Vanity with Marble Top and Sleek Storage',
    images: [
      {
        src: '/images/pages/clearance/04-espresso-vanity.webp',
        alt: 'Modern Espresso Shaker-Style Vanity',
        portrait: true,
      },
    ],
    paragraphs: [
      'This stylish bathroom vanity showcases a sleek Shaker-style design in a rich espresso color. The vanity is topped with a luxurious marble countertop, complementing the clean, modern look. A matching mirror with a glass finish enhances the space, adding depth and brightness.',
      'The vanity sink base features a top drawer for convenient storage, while the additional cabinets with legs offer a refined, elevated appearance. Fitted with modern handles and knobs, this vanity seamlessly blends functionality with elegant design, making it a perfect addition to any contemporary bathroom.',
    ],
    price: '$2,500',
  },
  {
    title: 'Modern Kitchen with Farmhouse Sink and Wine Storage',
    images: [
      {
        src: '/images/pages/clearance/05-farmhouse-sink.webp',
        alt: 'Modern Kitchen with Farmhouse Sink',
      },
    ],
    paragraphs: [
      'Sleek and modern kitchen cabinet set in a soft, light gray finish. The cabinetry features a blend of open shelving and closed storage, providing both display and functional space. A standout feature is the deep farmhouse-style sink with a matching stone countertop, creating a rustic yet contemporary vibe. The countertop extends into an angular bar or workspace, offering additional prep space. Integrated into the design is a stylish wine storage cabinet with a crisscross pattern, perfect for displaying bottles in an organized and elegant manner. The cabinet doors and drawers have a classic panel design, paired with brushed metal handles, enhancing the clean and timeless aesthetic.',
    ],
    price: '$3,000',
  },
  {
    title: 'Classic Maple Kitchen Cabinet Set - Warm and Inviting Design',
    images: [
      {
        src: '/images/pages/clearance/06-classic-maple.webp',
        alt: 'Classic Maple Kitchen Cabinet Set',
      },
    ],
    paragraphs: [
      'This traditional kitchen cabinet set features solid maple cabinetry with a warm honey finish, creating an inviting and timeless appeal. The design includes a mix of glass-front upper cabinets, standard cabinets, and a built-in wine rack, offering both elegance and practical storage options. Rich dark countertops complement the natural wood tones, adding depth and contrast to the space.',
      'The corner cabinet design maximizes storage while maintaining an open and accessible layout. Decorative details, such as the mullion glass doors and crown molding, enhance the classic charm. Multiple drawers and lower cabinets provide ample space for kitchen essentials.',
    ],
    price: '$3,820',
  },
  {
    title: 'Modern Charcoal Gray Kitchen Cabinet Set - Sleek and Functional Design',
    images: [
      {
        src: '/images/pages/clearance/07-charcoal-gray.webp',
        alt: 'Modern Charcoal Gray Kitchen Cabinet Set',
      },
    ],
    paragraphs: [
      'This contemporary kitchen cabinet set showcases a rich charcoal gray finish, delivering a bold yet timeless look that complements various kitchen styles. The set features a combination of frosted glass-front upper cabinets and solid panel doors, enhancing both style and functionality. Sleek, brushed nickel handles add a touch of modern elegance.',
      'A striking stainless steel farmhouse sink serves as the centerpiece, blending industrial charm with practical use. The set includes generous storage options with tall pantry cabinets, multiple drawers, and a spacious countertop with a clean, white marble-like finish that offers durability and contrast.',
    ],
    price: '$4,020',
  },
  {
    title: 'Vibrant Blue Kitchen Cabinet Set - Bold and Contemporary Design',
    images: [
      {
        src: '/images/pages/clearance/08-vibrant-blue.webp',
        alt: 'Vibrant Blue Kitchen Cabinet Set',
        portrait: true,
      },
    ],
    paragraphs: [
      'Brighten up your kitchen with this eye-catching blue cabinet set, designed to add a pop of color while maintaining a clean and modern aesthetic. The sleek, flat-panel doors offer a minimalist look, perfect for contemporary spaces. The bold blue finish brings personality and energy to the kitchen, making it a true conversation starter.',
      'The set includes upper and lower cabinets, providing functional storage options. The durable laminate countertops offer ample workspace, while the simple design ensures easy pairing with a variety of appliances and decor styles.',
    ],
    price: '$3,820',
  },
  {
    title: 'Warm Maple Kitchen Cabinet Set - Classic and Functional Design',
    images: [
      {
        src: '/images/pages/clearance/09-warm-maple-a.webp',
        alt: 'Warm Maple Kitchen Cabinet Set, photo 1 of 2',
      },
      {
        src: '/images/pages/clearance/09-warm-maple-b.webp',
        alt: 'Warm Maple Kitchen Cabinet Set, photo 2 of 2',
      },
    ],
    paragraphs: [
      'This inviting kitchen cabinet set features solid maple cabinetry in a warm honey finish, combining traditional charm with modern functionality. The set includes a mix of solid panel doors and elegant glass-front cabinets with grid detailing, perfect for displaying dishes or decor. The black granite-style countertops provide a striking contrast, adding depth and durability to the workspace.',
      'With ample storage options, including deep drawers, upper and lower cabinets, and corner units, this set maximizes kitchen organization. Sleek brushed nickel handles complete the look, offering a polished and cohesive design.',
    ],
    price: '$3,820',
  },
  {
    title: 'Elegant White Kitchen Cabinet Set - Bright and Timeless Design',
    images: [
      {
        src: '/images/pages/clearance/10-elegant-white.webp',
        alt: 'Elegant White Kitchen Cabinet Set',
      },
    ],
    paragraphs: [
      'This beautifully crafted white kitchen cabinet set offers a fresh and timeless look, ideal for both classic and contemporary spaces. The lower cabinets feature raised panel doors and drawers with brushed nickel handles, adding subtle sophistication. A speckled quartz-style countertop complements the crisp white cabinetry, creating a bright and welcoming workspace.',
      'Two tall glass-front upper cabinets with frosted panels provide display and storage options, perfect for showcasing dishware or decorative pieces. The central open space is designed for a sink or stovetop, giving flexibility in kitchen design.',
    ],
    price: '$2,800',
  },
  {
    title: 'Elegant Grey Kitchen Cabinet Set - Refined and Functional Design',
    images: [
      {
        src: '/images/pages/clearance/11-elegant-grey.webp',
        alt: 'Elegant Grey Kitchen Cabinet Set',
      },
    ],
    paragraphs: [
      'This sleek grey kitchen cabinet set blends modern charm with classic elegance. The soft grey finish on the cabinetry creates a calm and neutral backdrop, while the raised panel detailing adds subtle sophistication. Crystal-like knobs on the drawers and doors give the set a refined touch, enhancing its contemporary appeal.',
      'Topped with a durable, marble-style countertop in light grey tones, this set offers plenty of workspace while maintaining a cohesive design. The integrated stainless steel sink and modern faucet provide both style and practicality, making it perfect for daily use.',
    ],
    price: '$3,500',
  },
  {
    title: 'Modern Kitchen Island Set - Sleek and Minimalist Design',
    images: [
      {
        src: '/images/pages/clearance/12-kitchen-island.webp',
        alt: 'Modern Kitchen Island Set',
        portrait: true,
      },
    ],
    paragraphs: [
      'This contemporary kitchen island set offers a perfect blend of style and functionality. The base cabinets feature a rich, textured wood finish in deep gray tones, creating a sophisticated look that contrasts beautifully with the light, marble-style quartz countertop. The spacious countertop provides ample workspace, ideal for meal prep, serving, or casual dining.',
      'A sleek, integrated sink and modern faucet are included, offering convenience and a streamlined appearance. The minimalist design of the flat-panel cabinets enhances the modern aesthetic, while hidden handles maintain a clean and seamless look.',
    ],
    price: '$2,800',
  },
  {
    title: 'Stylish Bathroom Vanity Combos - Modern and Functional Designs',
    images: [
      {
        src: '/images/pages/clearance/13-vanity-combos.webp',
        alt: 'Stylish Bathroom Vanity Combos',
      },
    ],
    paragraphs: [
      'Upgrade your bathroom with these stylish vanity combos, each featuring a sleek countertop, integrated sink, and modern faucet for easy maintenance and convenience.',
    ],
    bullets: [
      'Light Gray Vanity: soft gray finish with a white countertop, black matte hardware, and ample storage.',
      'Rich Brown Vanity: warm wood tones, shaker-style doors, brushed nickel handles, and a spacious under-sink cabinet.',
      'White Vanity: minimalist all-white design with curved sink edges and a sleek faucet.',
    ],
    price: '$309.99',
    priceNote: 'each',
  },
  {
    title: 'Elegant Espresso Kitchen Cabinet Set - Timeless and Versatile Design',
    images: [
      {
        src: '/images/pages/clearance/14-elegant-espresso.webp',
        alt: 'Elegant Espresso Kitchen Cabinet Set',
        portrait: true,
      },
    ],
    paragraphs: [
      'This sophisticated espresso kitchen cabinet set offers a rich, deep finish that adds warmth and luxury to any kitchen. The classic shaker-style cabinets are complemented by sleek, brushed nickel handles, giving the set a refined and modern touch. The combination of open shelving, glass-front cabinets, and deep drawers provides versatile storage options for both everyday essentials and decorative pieces.',
      'A durable white quartz-style countertop adds a crisp contrast to the dark cabinetry, while the integrated sink and modern pull-down faucet bring practicality and style. The corner layout maximizes workspace and flow, making this set ideal for cooking and entertaining.',
    ],
    price: '$4,020',
  },
  {
    title: 'Contemporary Two-Tone Kitchen Cabinet Set - Sleek and Modern Design',
    images: [
      {
        src: '/images/pages/clearance/15-two-tone.webp',
        alt: 'Contemporary Two-Tone Kitchen Cabinet Set',
      },
    ],
    paragraphs: [
      'This stylish two-tone kitchen cabinet set blends modern aesthetics with practical functionality. The upper cabinets are finished in crisp white for a bright and airy feel, while the lower cabinets feature a textured gray wood finish, adding depth and a touch of sophistication. The contrasting black hardware on both levels enhances the sleek, contemporary design.',
      'A durable white quartz-style countertop runs seamlessly across the entire set, providing ample workspace. The layout includes a mix of tall pantry storage, spacious drawers, and streamlined cabinets, making organization effortless while maintaining a minimalist appeal.',
    ],
    price: '$3,820',
  },
  {
    title: 'Modern L-Shaped Sapphire Blue Kitchen with Clean Shaker Design',
    images: [
      {
        src: '/images/pages/clearance/16-sapphire-blue.webp',
        alt: 'Modern L-Shaped Sapphire Blue Kitchen',
      },
    ],
    paragraphs: [
      'A bold and refreshing L-shaped kitchen layout featuring striking sapphire-blue shaker cabinets that instantly elevate the space with a contemporary, vibrant personality. The clean, recessed-panel doors create a timeless look, while the smooth matte finish adds a designer touch that stands out beautifully against neutral walls and flooring.',
      'This layout offers abundant storage with a smart combination of base cabinets, tall pantry units, and multiple uppers - perfect for keeping your kitchen organized and clutter-free. The seamless integration of a dishwasher opening makes this set functional and ready for everyday convenience. Paired with a sleek countertop (not included), this kitchen can transform any home into a modern, stylish cooking space.',
    ],
    price: '$3,820',
  },
  {
    title: 'Contemporary Berry Red Kitchen Set With Decorative Mesh Uppers',
    images: [
      {
        src: '/images/pages/clearance/17-berry-red.webp',
        alt: 'Contemporary Berry Red Kitchen Set',
      },
    ],
    paragraphs: [
      'A striking and modern kitchen setup featuring rich berry-red shaker cabinets that add bold personality to any space. The clean door profiles offer a timeless touch, while the deep red finish brings warmth and sophistication. Decorative mesh-front upper cabinets introduce a stylish designer element - perfect for showcasing items while allowing ventilation and visual interest.',
      'This set provides excellent functionality with a long stretch of base cabinets, multiple deep drawers, and spacious uppers for organized storage. The stainless-look countertop enhances the contemporary feel, pairing beautifully with the cabinet color for a balanced, upscale presentation. Ideal for kitchens, utility rooms, studios, or creative spaces where both style and storage matter.',
    ],
    price: '$1,399',
  },
  {
    title: 'Classic Cream Beadboard Island with Granite Countertop & Double-Bowl Sink',
    images: [
      {
        src: '/images/pages/clearance/18-cream-beadboard.webp',
        alt: 'Classic Cream Beadboard Island',
      },
    ],
    paragraphs: [
      'A charming and functional island setup featuring timeless cream beadboard cabinetry that adds warmth and cottage-style character to any kitchen space. The detailed vertical paneling on each door enhances the handcrafted look, creating a cozy yet elegant feel. Smooth black knobs provide the perfect contrast, completing the classic aesthetic.',
      'Topped with a stunning multi-tone granite countertop, this island brings both durability and high-end appeal. The natural stone pattern adds depth and luxury, while the integrated stainless-steel double-bowl sink and faucet make it fully ready for everyday prep and cleanup. With multiple base cabinets and drawers, this island offers generous storage and a spacious working surface - ideal for cooking, entertaining, or expanding your kitchen layout.',
    ],
    price: '$1,599',
  },
  {
    title: 'Compact White Stacked Washer-Dryer Laundry Center',
    images: [
      {
        src: '/images/pages/clearance/19-washer-dryer-a.webp',
        alt: 'Compact White Stacked Washer-Dryer Laundry Center, photo 1 of 2',
        portrait: true,
      },
      {
        src: '/images/pages/clearance/19-washer-dryer-b.webp',
        alt: 'Compact White Stacked Washer-Dryer Laundry Center, photo 2 of 2',
        portrait: true,
      },
    ],
    paragraphs: [
      'A practical and space-saving laundry solution designed for maximum efficiency. This clean white stacked washer–dryer unit features a top-mounted dryer with easy-to-use mechanical controls and a front-load door for convenient access. The lower top-load washer offers a deep wash basin suitable for everyday laundry needs, making it perfect for apartments, small homes, basements, or utility spaces.',
      'Its vertical design allows you to enjoy full-size functionality while saving valuable floor space. With durable construction, simple controls, and a classic look that fits into any décor, this laundry center is built for reliability and ease of use.',
    ],
    price: '$1,069',
  },
  {
    title: 'Modern Gray Island with Sleek Black Countertop & Integrated Prep Sink',
    images: [{ src: '/images/pages/clearance/20-gray-island.webp', alt: 'Modern Gray Island' }],
    paragraphs: [
      'A stylish and functional island designed to add both workspace and storage to your kitchen. This modern gray cabinet base features clean shaker detailing paired with elegant brushed-nickel handles, giving it a contemporary yet timeless appeal. The angled side panels add architectural interest, making the island a standout feature in any layout.',
      'The dark, stone-look countertop provides a durable and sophisticated surface ideal for meal prep, serving, or entertaining. An integrated stainless-steel prep sink enhances convenience - perfect for rinsing produce, washing hands, or supporting a busy cooking workflow. Multiple deep drawers offer excellent storage for utensils, pots, or kitchen essentials.',
    ],
    price: '$1,000',
  },
  {
    title: 'Warm Maple L-Shaped Kitchen with Shaker Cabinets & Stone-Look Counters',
    images: [
      { src: '/images/pages/clearance/21-maple-l-shaped.webp', alt: 'Warm Maple L-Shaped Kitchen' },
    ],
    paragraphs: [
      'A welcoming and practical L-shaped kitchen featuring warm maple shaker cabinets that bring natural charm and timeless appeal to any home. The clean, recessed-panel doors create a classic look, while the rich wood tone adds warmth and brightness to the space. Paired with stone-look laminate countertops, this kitchen offers durability and style in one complete package.',
      'This layout provides excellent storage with tall pantry-style cabinets, multiple uppers, and spacious base cabinets for everyday essentials. The long continuous countertop creates a generous work surface, while the integrated corner sink setup adds convenience and functionality. Perfect for homeowners looking for a ready-to-install kitchen with a comfortable traditional feel.',
    ],
    price: '$3,500',
  },
  {
    title: 'Two-Tone Transitional Cabinet Set with Glass Uppers & Granite Countertop',
    images: [
      {
        src: '/images/pages/clearance/22-two-tone-transitional.webp',
        alt: 'Two-Tone Transitional Cabinet Set',
      },
    ],
    paragraphs: [
      'A beautifully balanced two-tone cabinet set combining modern elegance with classic detail. The upper cabinets feature crisp white shaker doors - some with glass fronts for stylish display storage - bringing brightness and openness to the design. Clean lines and subtle detailing create a timeless, upscale look perfect for dining rooms, built-ins, home offices, or extended kitchen storage.',
      'The deep charcoal base cabinets add sophisticated contrast and anchor the space with richness and depth. Paired with brushed brass hardware, the cabinetry feels refined and contemporary. A stunning granite-style countertop runs the full length, offering durable surface space for décor, serving, or functional everyday use.',
    ],
    price: '$2,400',
  },
  {
    title: 'Elegant Espresso Cabinet Set with Laminate Countertop & Built-In Wine Rack',
    images: [
      { src: '/images/pages/clearance/23-espresso-12ft.webp', alt: 'Elegant Espresso Cabinet Set' },
    ],
    paragraphs: [
      'A sophisticated 12 ft cabinet set featuring rich espresso shaker doors that bring warmth, depth, and timeless elegance to any home. The dark finish pairs beautifully with the detailed door profiles and brass-style hardware, creating a classic upscale look suitable for kitchens, dining areas, or stylish storage spaces.',
      'The centerpiece of this set is the built-in wine rack, offering a convenient and attractive way to store bottles while adding a designer touch. Ample base and upper cabinets provide generous storage, while the durable laminate countertop offers a spacious and practical work surface with a natural stone appearance.',
    ],
    price: '$1,340',
  },
  {
    title: 'Modern 5FT Walnut-Style Cabinet Set (Countertop Not Included)',
    images: [
      {
        src: '/images/pages/clearance/24-walnut-5ft.webp',
        alt: 'Modern 5FT Walnut-Style Cabinet Set',
        portrait: true,
      },
    ],
    paragraphs: [
      'A sleek and contemporary 5-foot cabinet set featuring a rich walnut-style finish that brings warmth and modern simplicity to any small kitchen, kitchenette, office break room, or workspace. The flat-panel door design delivers a clean, minimalistic look, while the woodgrain texture adds a natural, stylish touch.',
      'Despite its compact size, the set offers functional storage with multiple base cabinets ideal for everyday essentials. Its streamlined design makes it perfect for tight spaces or budget-friendly remodels, providing a polished and practical solution without sacrificing style.',
    ],
    price: '$599',
  },
  {
    title: '4FT Light Maple Cabinet Set (Countertops Not Included)',
    images: [
      {
        src: '/images/pages/clearance/25-light-maple-4ft.webp',
        alt: '4FT Light Maple Cabinet Set',
        portrait: true,
      },
    ],
    paragraphs: [
      'A clean and modern 4-foot cabinet set featuring a warm light-maple finish that brings a soft, natural look to any space. The smooth flat-panel doors create a sleek, contemporary aesthetic, making this set ideal for small kitchens, studio apartments, laundry rooms, office pantries, or compact storage areas.',
      'Despite its minimal footprint, the set provides practical storage with multiple base and wall cabinets - perfect for organizing daily essentials. Its simple, versatile design blends easily with any décor and offers a budget-friendly, ready-to-install solution.',
    ],
    price: '$699',
  },
  {
    title: '7FT Mocha Shaker Cabinet Set (Countertops Not Included)',
    images: [
      {
        src: '/images/pages/clearance/26-mocha-shaker-7ft.webp',
        alt: '7FT Mocha Shaker Cabinet Set',
        portrait: true,
      },
    ],
    paragraphs: [
      'A warm and elegant 7-foot cabinet set featuring a rich mocha finish that brings depth and sophistication to any kitchen or storage space. The classic shaker-style doors provide clean lines and timeless appeal, making this set versatile enough for both modern and traditional interiors.',
      'With a thoughtful mix of wall and base cabinets, this compact set offers practical storage for everyday essentials while maintaining a polished, cohesive look. The durable construction and smooth finish make it an excellent choice for budget-friendly remodels, rental units, office break rooms, or secondary kitchen areas.',
    ],
    price: '$799',
  },
  {
    title: 'Tall Pantry Cabinets - Multiple Styles Available',
    images: [
      {
        src: '/images/pages/clearance/27-tall-pantry.webp',
        alt: 'Tall Pantry Cabinets',
        portrait: true,
      },
    ],
    paragraphs: [
      'A great selection of tall pantry cabinets perfect for adding essential storage to any kitchen, laundry room, garage, or utility space. This set features a variety of finishes - from warm traditional maple to modern textured gray - allowing you to match your existing décor or create a fresh new look.',
      'Each pantry cabinet offers full-height storage ideal for food items, small appliances, cleaning supplies, or bulk goods. With sturdy construction and spacious interiors, these units are designed to maximize vertical space while keeping your home organized and efficient.',
    ],
    price: 'From $199',
  },
  {
    title: 'Cream Glass-Front Upper Cabinet Set with Decorative Shelf',
    images: [
      {
        src: '/images/pages/clearance/28-cream-glass-front.webp',
        alt: 'Cream Glass-Front Upper Cabinet Set',
      },
    ],
    paragraphs: [
      'A beautifully detailed upper cabinet set featuring elegant cream shaker doors with clear glass inserts - perfect for displaying dishes, décor pieces, or collectibles. The light finish brightens any space, adding an airy, refined touch suitable for kitchens, dining rooms, or built-in wall installations.',
      'The centerpiece of this set is the decorative arched shelf with panelled backing, creating a charming focal point that adds both style and function. With multiple adjustable shelves behind glass doors, this set offers practical storage while enhancing the overall aesthetic of your home.',
    ],
    price: '$299',
  },
  {
    title: '4FT Matte Charcoal Cabinet Set (Countertops Not Included)',
    images: [
      {
        src: '/images/pages/clearance/29-matte-charcoal-4ft.webp',
        alt: '4FT Matte Charcoal Cabinet Set',
        portrait: true,
      },
    ],
    paragraphs: [
      'A sleek, modern cabinet set designed with smooth matte charcoal doors for a clean and contemporary look. The flat-panel style enhances the minimalist aesthetic, making this set a perfect fit for modern kitchens, office break rooms, studio spaces, or compact apartment layouts.',
      'This 4-foot configuration includes both upper and lower cabinets, providing practical storage for everyday items. The dark charcoal finish pairs well with nearly any countertop or color scheme, offering versatility and a high-end visual appeal at a budget-friendly price.',
    ],
    price: '$599',
  },
  {
    title: 'Modern Mirrored Medicine Cabinet with Adjustable Glass Shelves',
    images: [
      {
        src: '/images/pages/clearance/30-mirrored-medicine-cabinet-a.webp',
        alt: 'Modern Mirrored Medicine Cabinet, photo 1 of 3',
        portrait: true,
      },
      {
        src: '/images/pages/clearance/30-mirrored-medicine-cabinet-b.webp',
        alt: 'Modern Mirrored Medicine Cabinet, photo 2 of 3',
        portrait: true,
      },
      {
        src: '/images/pages/clearance/30-mirrored-medicine-cabinet-c.webp',
        alt: 'Modern Mirrored Medicine Cabinet, photo 3 of 3',
        portrait: true,
      },
    ],
    paragraphs: [
      'A sleek and contemporary medicine cabinet designed with a full-mirror front that blends seamlessly into any modern bathroom. The clean, frameless look offers a high-end aesthetic while providing essential storage space behind the mirror.',
      'Inside, the cabinet features multiple adjustable glass shelves, allowing you to organize toiletries, medications, grooming items, and bathroom essentials with ease. The soft-close hinges add a smooth, premium feel, and the bright white interior makes everything easy to see and access.',
      'Perfect for bathrooms, powder rooms, or guest spaces, this cabinet delivers a polished look paired with practical everyday functionality.',
    ],
    price: '$100',
  },
];
