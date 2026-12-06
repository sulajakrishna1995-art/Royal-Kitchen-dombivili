export type DietaryType = 'veg' | 'egg';

export type MenuCategoryId =
  | 'south-indian'
  | 'breads'
  | 'rice'
  | 'curry'
  | 'fast-foods'
  | 'beverages'
  | 'dessert';

export interface MenuVariant {
  id: string;
  label: string;
  price: number;
  mrpLabel?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategoryId;
  dietary: DietaryType;
  price: number;
  mrpLabel?: string;
  description?: string;
  recommended?: boolean;
  variants?: MenuVariant[];
}

export interface MenuCategory {
  id: MenuCategoryId;
  title: string;
  subtitle: string;
  recommendedGroup?: boolean;
}

export const MENU_CATEGORIES: MenuCategory[] = [
  {
    id: 'south-indian',
    title: 'South Indian & Tiffin Classics',
    subtitle: 'Steamed idlis, crisp dosas, fluffy appams, medu vada, and hot puris served fresh',
  },
  {
    id: 'breads',
    title: 'Recommended for You — Breads',
    subtitle: 'Flaky parathas, layered Kerala-style parottas, and soft homestyle chapatis',
    recommendedGroup: true,
  },
  {
    id: 'rice',
    title: 'Recommended for You — Rice',
    subtitle: 'Aromatic biryanis and wok-tossed fried rice cooked to order',
    recommendedGroup: true,
  },
  {
    id: 'curry',
    title: 'Recommended for You — Curry, Kurma and Bhaji',
    subtitle: 'Rich gravies, homestyle dry & gravy bhajis, and signature mappas in 250 g & 500 g portions',
    recommendedGroup: true,
  },
  {
    id: 'fast-foods',
    title: 'Fast Foods',
    subtitle: 'Mumbai-style vada pav, toasted grilled sandwiches, and hot masala Maggi bowls',
  },
  {
    id: 'beverages',
    title: 'Beverages',
    subtitle: 'Fresh mango shakes, spiced chai, filter-style coffee, and malted classics',
  },
  {
    id: 'dessert',
    title: 'Dessert',
    subtitle: 'Chilled sweet finale',
  },
];

export const MENU_ITEMS: MenuItem[] = [
  // South Indian & Tiffin Classics
  {
    id: 'si-3-idli',
    name: '3 Idli, Sambhar, Coconut Chutney',
    category: 'south-indian',
    dietary: 'veg',
    price: 99,
    description: 'Three soft steamed rice-lentil idlis paired with hot vegetable sambhar and fresh coconut chutney.',
  },
  {
    id: 'si-15-button-idli',
    name: '15 Button Idli, Sambhar, Coconut Chutney',
    category: 'south-indian',
    dietary: 'veg',
    price: 110,
    description: 'Fifteen bite-sized mini button idlis served with flavourful sambhar and coconut chutney.',
  },
  {
    id: 'si-2-uttapam',
    name: '2 Uttapam, Sambhar, Coconut Chutney',
    category: 'south-indian',
    dietary: 'veg',
    price: 110,
    description: 'Two thick, golden-griddled uttapams accompanied by sambhar and coconut chutney.',
  },
  {
    id: 'si-paper-dosa',
    name: '1 Paper Dosa, Sambhar, Coconut Chutney',
    category: 'south-indian',
    dietary: 'veg',
    price: 90,
    description: 'Crisp, wafer-thin golden paper dosa served with sambhar and coconut chutney.',
  },
  {
    id: 'si-butter-dosa',
    name: '1 Butter Dosa, Sambhar, Coconut Chutney',
    category: 'south-indian',
    dietary: 'veg',
    price: 99,
    description: 'Golden crisp dosa finished with rich butter, served alongside sambhar and coconut chutney.',
  },
  {
    id: 'si-ghee-dosa',
    name: '1 Ghee Dosa, Sambhar, Coconut Chutney',
    category: 'south-indian',
    dietary: 'veg',
    price: 99,
    description: 'Fragrant pure-ghee roasted dosa paired with sambhar and coconut chutney.',
  },
  {
    id: 'si-masala-dosa',
    name: '1 Masala Dosa, Sambhar, Coconut Chutney',
    category: 'south-indian',
    dietary: 'veg',
    price: 120,
    description: 'Crisp dosa stuffed with spiced potato masala, served with sambhar and coconut chutney.',
  },
  {
    id: 'si-appam-egg-maffas',
    name: '2 Appam, 1 Egg Maffas',
    category: 'south-indian',
    dietary: 'egg',
    price: 115,
    description: 'Two lacy soft-centered rice appams served with creamy spiced egg maffas curry.',
  },
  {
    id: 'si-appam-veg-kurma',
    name: '2 Appam, Mixed Vegetable Kurma',
    category: 'south-indian',
    dietary: 'veg',
    price: 110,
    description: 'Two tender appams paired with aromatic coconut-spiced mixed vegetable kurma.',
  },
  {
    id: 'si-puri-kurma',
    name: '5 Puri, Mix Vegetable Kurma (Curry)',
    category: 'south-indian',
    dietary: 'veg',
    price: 120,
    description: 'Five puffed golden wheat puris served with rich mixed vegetable kurma curry.',
  },
  {
    id: 'si-puri-sukha-bhaji',
    name: '5 Puri, Potato Bhaji (Sukha)',
    category: 'south-indian',
    dietary: 'veg',
    price: 110,
    description: 'Five hot puris accompanied by classic dry-spiced sukha potato bhaji.',
  },
  {
    id: 'si-puri-gila-bhaji',
    name: '5 Puri, Potato Bhaji (Gila)',
    category: 'south-indian',
    dietary: 'veg',
    price: 115,
    description: 'Five puffed puris served with comforting homestyle gravy-style gila potato bhaji.',
  },
  {
    id: 'si-medu-vada',
    name: '3 Medu Vada, Sambar, Coconut Chutney',
    category: 'south-indian',
    dietary: 'veg',
    price: 110,
    description: 'Three crisp, fluffy urad dal medu vadas served with hot sambar and fresh coconut chutney.',
  },
  {
    id: 'si-appam-egg-bullseye',
    name: '2 Appam + 1 Egg Bullseye + Coconut Chutney',
    category: 'south-indian',
    dietary: 'egg',
    price: 139,
    mrpLabel: 'listed MRP',
    description: 'Two freshly steamed appams with sunny-side-up egg bullseye and coconut chutney.',
    variants: [
      {
        id: '1-egg',
        label: '2 Appam + 1 Egg Bullseye + Coconut Chutney',
        price: 139,
        mrpLabel: 'listed MRP',
      },
      {
        id: '2-egg',
        label: '2 Appam + 2 Egg Bullseye',
        price: 139,
        mrpLabel: 'listed MRP',
      },
    ],
  },

  // Recommended for You — Breads
  {
    id: 'br-wheat-paratha',
    name: 'Wheat Paratha',
    category: 'breads',
    dietary: 'veg',
    price: 35,
    recommended: true,
    description: 'Whole-wheat flatbread pan-cooked golden on the tawa.',
  },
  {
    id: 'br-maida-paratha',
    name: 'Maida Paratha',
    category: 'breads',
    dietary: 'veg',
    price: 30,
    recommended: true,
    description: 'Soft, flaky refined-flour paratha cooked crisp on the griddle.',
  },
  {
    id: 'br-chapati',
    name: 'Chapati',
    category: 'breads',
    dietary: 'veg',
    price: 10,
    recommended: true,
    description: 'Light, soft whole-wheat homestyle chapati.',
  },
  {
    id: 'br-maida-parotta',
    name: 'Maida Parotta',
    category: 'breads',
    dietary: 'veg',
    price: 35,
    mrpLabel: 'listed MRP',
    recommended: true,
    description: 'Multi-layered flaky South Indian style maida parotta.',
  },
  {
    id: 'br-wheat-parotta',
    name: 'Wheat Parotta',
    category: 'breads',
    dietary: 'veg',
    price: 30,
    recommended: true,
    description: 'Flaky layered parotta prepared with wholesome wheat flour.',
  },

  // Recommended for You — Rice
  {
    id: 'rc-veg-fried-rice',
    name: 'Mix Vegetable Fried Rice',
    category: 'rice',
    dietary: 'veg',
    price: 135,
    recommended: true,
    description: 'Aromatic long-grain rice stir-fried with crisp garden vegetables and seasonings.',
  },
  {
    id: 'rc-egg-fried-rice',
    name: 'Egg Fried Rice',
    category: 'rice',
    dietary: 'egg',
    price: 170,
    recommended: true,
    description: 'Wok-tossed fried rice with scrambled eggs, spring greens, and aromatic spices.',
  },
  {
    id: 'rc-egg-biryani',
    name: 'Egg Biryani (2 eggs)',
    category: 'rice',
    dietary: 'egg',
    price: 260,
    recommended: true,
    description: 'Fragrant spiced basmati biryani layered with two whole eggs and caramelized aromatics.',
  },
  {
    id: 'rc-veg-biryani-raita',
    name: 'Veg Biryani with Raita Combo',
    category: 'rice',
    dietary: 'veg',
    price: 210,
    recommended: true,
    description: 'Spiced vegetable biryani served as a wholesome combo with cool cucumber-herb raita.',
  },

  // Recommended for You — Curry, Kurma and Bhaji
  {
    id: 'cu-mixed-veg-kurma',
    name: 'Mixed Vegetable Kurma (Curry)',
    category: 'curry',
    dietary: 'veg',
    price: 70,
    recommended: true,
    description: 'Creamy, aromatic South Indian mixed vegetable kurma slow-simmered with coconut and spices.',
    variants: [
      { id: '250g', label: '250 g', price: 70 },
      { id: '500g', label: '500 g', price: 120 },
    ],
  },
  {
    id: 'cu-potato-sukhi-bhaji',
    name: 'Potato Sukhi Bhaji',
    category: 'curry',
    dietary: 'veg',
    price: 60,
    recommended: true,
    description: 'Tempered dry potato bhaji finished with mustard seeds, curry leaves, and turmeric.',
    variants: [
      { id: '250g', label: '250 g', price: 60 },
      { id: '500g', label: '500 g', price: 105 },
    ],
  },
  {
    id: 'cu-potato-gilla-bhaji',
    name: 'Potato Gilla Bhaji',
    category: 'curry',
    dietary: 'veg',
    price: 65,
    recommended: true,
    description: 'Soft, lightly spiced potato bhaji in a comforting homestyle gravy.',
    variants: [
      { id: '250g', label: '250 g', price: 65 },
      { id: '500g', label: '500 g', price: 115 },
    ],
  },
  {
    id: 'cu-methi-bhaji',
    name: 'Methi Bhaji',
    category: 'curry',
    dietary: 'veg',
    price: 110,
    recommended: true,
    description: 'Fresh fenugreek leaves sautéed with aromatic garlic and traditional spices.',
    variants: [
      { id: '250g', label: '250 g', price: 110 },
      { id: '500g', label: '500 g', price: 195 },
    ],
  },
  {
    id: 'cu-dal-tadka',
    name: 'Dal Tadka',
    category: 'curry',
    dietary: 'veg',
    price: 140,
    recommended: true,
    description: 'Slow-cooked yellow lentils finished with a fragrant ghee-cumin and garlic tempering.',
  },
  {
    id: 'cu-paneer-butter-masala',
    name: 'Paneer Butter Masala',
    category: 'curry',
    dietary: 'veg',
    price: 115,
    recommended: true,
    description: 'Soft cottage cheese cubes simmered in a velvety tomato-butter cashew gravy.',
    variants: [
      { id: '250g', label: '250 g', price: 115 },
      { id: '500g', label: '500 g', price: 190 },
    ],
  },
  {
    id: 'cu-egg-mappas',
    name: 'Egg Mappas',
    category: 'curry',
    dietary: 'egg',
    price: 75,
    recommended: true,
    description: 'Kerala-style coconut milk egg curry delicately spiced with black pepper and curry leaves.',
    variants: [
      { id: '250g', label: '250 g', price: 75 },
      { id: '500g', label: '500 g', price: 110 },
    ],
  },
  {
    id: 'cu-sambhar-chutney',
    name: 'Sambhar (200 g) with Coconut Chutney (200 g)',
    category: 'curry',
    dietary: 'veg',
    price: 65,
    recommended: true,
    description: 'Generous 200 g portion of hot vegetable sambhar paired with 200 g fresh coconut chutney.',
  },
  {
    id: 'cu-kaju-paneer-masala',
    name: 'Kaju Paneer Masala (500 g)',
    category: 'curry',
    dietary: 'veg',
    price: 210,
    recommended: true,
    description: 'Rich 500 g curry combining roasted cashews and paneer in a royal spiced gravy.',
  },
  {
    id: 'cu-egg-bhurji',
    name: 'Egg Bhurji/Bhaji',
    category: 'curry',
    dietary: 'egg',
    price: 180,
    recommended: true,
    description: 'Spiced scrambled egg bhurji cooked with onions, tomatoes, green chillies, and fresh coriander.',
  },
  {
    id: 'cu-paneer-bhurji',
    name: 'Paneer Bhurji/Bhaji (500 g)',
    category: 'curry',
    dietary: 'veg',
    price: 180,
    recommended: true,
    description: 'Generous 500 g portion of crumbled paneer sautéed with masala onions, peppers, and herbs.',
  },

  // Fast Foods
  {
    id: 'ff-mixed-veg-maggi',
    name: 'Mixed Vegetable Maggi',
    category: 'fast-foods',
    dietary: 'veg',
    price: 110,
    description: 'Steaming masala Maggi noodles cooked with fresh mixed vegetables.',
  },
  {
    id: 'ff-cheese-maggi',
    name: 'Cheese Maggi',
    category: 'fast-foods',
    dietary: 'veg',
    price: 160,
    description: 'Rich, creamy masala Maggi loaded with melted cheese.',
  },
  {
    id: 'ff-paneer-maggie',
    name: 'Paneer Maggie',
    category: 'fast-foods',
    dietary: 'veg',
    price: 150,
    description: 'Spiced Maggi noodles tossed with soft diced paneer cubes.',
  },
  {
    id: 'ff-plain-masala-maggie',
    name: 'Plain Masala Maggie',
    category: 'fast-foods',
    dietary: 'veg',
    price: 90,
    description: 'Classic hot masala Maggi prepared fresh to order.',
  },
  {
    id: 'ff-vada-pav-3',
    name: 'Vada Pav (3 Pieces)',
    category: 'fast-foods',
    dietary: 'veg',
    price: 115,
    description: 'Three classic Mumbai-style spiced batata vada pavs served hot.',
  },
  {
    id: 'ff-cheese-vada-pav-2',
    name: 'Cheese Vada Pav (2 Pieces)',
    category: 'fast-foods',
    dietary: 'veg',
    price: 99,
    description: 'Two hot vada pavs topped with rich melted cheese.',
  },
  {
    id: 'ff-veg-grilled-sandwich',
    name: 'Veg Grilled Sandwich',
    category: 'fast-foods',
    dietary: 'veg',
    price: 70,
    description: 'Crisp golden-grilled sandwich layered with spiced fresh vegetables and green chutney.',
  },
  {
    id: 'ff-veg-cheese-grilled-sandwich',
    name: 'Veg Cheese Grilled Sandwich',
    category: 'fast-foods',
    dietary: 'veg',
    price: 90,
    description: 'Toasted vegetable grilled sandwich generously stuffed with melted cheese.',
  },

  // Beverages
  {
    id: 'bv-lemon-soda',
    name: 'Lemon Soda Juice',
    category: 'beverages',
    dietary: 'veg',
    price: 70,
    description: 'Chilled sparkling lemon soda refresher.',
  },
  {
    id: 'bv-mango-milkshake',
    name: 'Mango Milkshake',
    category: 'beverages',
    dietary: 'veg',
    price: 120,
    description: 'Creamy blended mango milkshake served chilled.',
  },
  {
    id: 'bv-mango-shake',
    name: 'Mango Shake',
    category: 'beverages',
    dietary: 'veg',
    price: 170,
    description: 'Thick, rich signature mango shake.',
  },
  {
    id: 'bv-nes-coffee',
    name: 'Nes Coffee',
    category: 'beverages',
    dietary: 'veg',
    price: 35,
    description: 'Hot, frothy classic Nescafé cup.',
  },
  {
    id: 'bv-boost',
    name: 'Boost',
    category: 'beverages',
    dietary: 'veg',
    price: 50,
    description: 'Warm malted chocolate energy drink.',
  },
  {
    id: 'bv-horlicks',
    name: 'Horlicks',
    category: 'beverages',
    dietary: 'veg',
    price: 50,
    description: 'Classic warm nourishing Horlicks milk beverage.',
  },
  {
    id: 'bv-bornvita',
    name: 'Bornvita',
    category: 'beverages',
    dietary: 'veg',
    price: 50,
    description: 'Rich chocolate malt Bornvita served hot.',
  },
  {
    id: 'bv-elaichi-tea',
    name: 'Elaichi Tea',
    category: 'beverages',
    dietary: 'veg',
    price: 35,
    description: 'Aromatic milk tea infused with crushed green cardamom.',
  },
  {
    id: 'bv-masala-tea',
    name: 'Masala Tea',
    category: 'beverages',
    dietary: 'veg',
    price: 35,
    description: 'Traditional Indian spiced chai brewed with aromatic whole spices.',
  },
  {
    id: 'bv-ginger-tea',
    name: 'Ginger Tea',
    category: 'beverages',
    dietary: 'veg',
    price: 35,
    description: 'Freshly brewed ginger-infused tea available as Black Tea or Milk Tea.',
    variants: [
      { id: 'black-tea', label: 'Black Tea', price: 35 },
      { id: 'milk-tea', label: 'Milk Tea', price: 35 },
    ],
  },
];
