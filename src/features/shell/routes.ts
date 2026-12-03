export type AppRoute = {
  href: string;
  label: string;
};

export const marketingRoutes: AppRoute[] = [
  { href: "/", label: "Catalog" },
  { href: "/tools", label: "Tools" },
];

export const productRoutes: AppRoute[] = [{ href: "/lists", label: "Lists" }];

export const accountRoutes: AppRoute[] = [
  { href: "/credits", label: "Credits" },
  { href: "/keys", label: "Keys" },
];
