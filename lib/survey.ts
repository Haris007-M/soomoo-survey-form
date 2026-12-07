// Shared survey data: products, answer options and types.
// Edit this file to change products, colours, prices or questions.

export type Category = "Jacket" | "Hoodie" | "Coat";

export interface Product {
  id: string;
  name: string;
  category: Category;
  image: string;
}

export const PRODUCTS: Product[] = [
  { id: "p1", name: "Utility Fleece Jacket (4 pockets)", category: "Jacket", image: "/products/1.webp" },
  { id: "p2", name: "Classic Bomber Jacket", category: "Jacket", image: "/products/2.jpg" },
  { id: "p3", name: "Oversized Pullover Hoodie", category: "Hoodie", image: "/products/hoodie.jpg" },
  { id: "p4", name: "Puffer Jacket", category: "Jacket", image: "/products/4.jpg" },
  { id: "p5", name: "Sherpa-Lined Denim Jacket", category: "Jacket", image: "/products/5.jpg" },
  { id: "p6", name: "Stand-Collar Bomber", category: "Jacket", image: "/products/6.jpg" },
  { id: "p7", name: "Leather Flight Jacket (collar)", category: "Jacket", image: "/products/7.jpg" },
  { id: "p8", name: "Leather Biker / Racer Jacket", category: "Jacket", image: "/products/8.jpg" },
  { id: "p9", name: "Wool Short Coat", category: "Coat", image: "/products/9.jpg" },
  { id: "p10", name: "Long Coat (Blazer Style)", category: "Coat", image: "/products/10.webp" },
];

export const CATEGORIES: Category[] = ["Jacket", "Hoodie", "Coat"];

export const AGE_GROUPS = ["Under 18", "18-24", "25-34", "35-44", "45+"] as const;

export const COLORS: { name: string; hex: string }[] = [
  { name: "Black", hex: "#111111" },
  { name: "Navy", hex: "#1f2a44" },
  { name: "Grey", hex: "#8a8f98" },
  { name: "Olive", hex: "#5b6b3a" },
  { name: "Brown / Camel", hex: "#a07850" },
  { name: "Sky Blue", hex: "#7fa7cf" },
  { name: "Cream / White", hex: "#efe9dc" },
  { name: "Maroon", hex: "#6d1f2a" },
];

export const PRICE_RANGES = [
  "Under Rs 3,000",
  "Rs 3,000 - 5,000",
  "Rs 5,000 - 8,000",
  "Rs 8,000 - 12,000",
  "Rs 12,000+",
] as const;

// Short labels so price buttons fit on one line (stored value stays the long one).
export const PRICE_SHORT: Record<string, string> = {
  "Under Rs 3,000": "< 3k",
  "Rs 3,000 - 5,000": "3k-5k",
  "Rs 5,000 - 8,000": "5k-8k",
  "Rs 8,000 - 12,000": "8k-12k",
  "Rs 12,000+": "12k+",
};

export const SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export const SHOP_WHERE = ["Online (Instagram / Facebook)", "Online store / website", "Shop / mall", "Both online and shop"] as const;
export const BUY_FREQUENCY = ["Less than once a year", "1 per year", "2-3 per year", "4+ per year"] as const;
export const PRIORITIES = ["Price", "Quality / fabric", "Style / design", "Warmth", "Brand"] as const;

export interface ProductChoice {
  productId: string;
  /** One or more colours the person would buy this product in. */
  colors: string[];
  price: string;
}

// The survey is for men only, so there is no gender question.
export interface SurveyResponse {
  id: string;
  createdAt: string;
  name?: string;
  city?: string;
  age: string;
  size: string;
  choices: ProductChoice[];
  shopWhere: string;
  frequency: string;
  priority: string;
  feedback?: string;
}

export type NewSurveyResponse = Omit<SurveyResponse, "id" | "createdAt">;
