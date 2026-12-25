import type { Order } from "../types";

export const products = [
  { slug: "ceramic-candle", name: "Ceramic candle", price: 34, image: "candle.webp", text: "Soy wax in a hand-glazed bowl. Burns for 45 hours." },
  { slug: "bottle-vase", name: "Bottle vase", price: 28, image: "bottle.webp", text: "Mouth-blown clear glass, 18 cm tall." },
  { slug: "olive-stem", name: "Olive stem", price: 12, image: "olive.webp", text: "A dried stem that keeps its colour for years." },
  { slug: "shelf-set", name: "Shelf set", price: 69, image: "set.webp", text: "The candle, the bottle vase and an olive stem." },
] as const;

export const productBySlug = (slug: string | undefined) => products.find((product) => product.slug === slug);
export const asset = (file: string) => `${import.meta.env.BASE_URL}${file}`;

export const itemsTotal = (items: Order["items"]) =>
  items.reduce((sum, { product, quantity }) => sum + (productBySlug(product)?.price ?? 0) * quantity, 0);

export const pageTitle = (path: string): string => {
  if (path === "/") return "Home";
  if (path === "/basket") return "Basket";
  if (path === "/orders") return "Orders";
  if (path === "/account") return "Account";
  return productBySlug(path.split("/").pop())?.name ?? path;
};

export const shopPaths = ["/", ...products.map(({ slug }) => `/products/${slug}`), "/basket", "/orders", "/account"];
