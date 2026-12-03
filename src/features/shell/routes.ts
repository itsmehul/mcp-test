export type AppRoute = {
  href: string;
  label: string;
};

export const productRoutes: AppRoute[] = [
  { href: "/", label: "Catalog" },
  { href: "/tools", label: "Tools" },
  { href: "/connect", label: "Connect" },
];

export const accountRoutes: AppRoute[] = [
  { href: "/credits", label: "Credits" },
  { href: "/keys", label: "Keys" },
];
