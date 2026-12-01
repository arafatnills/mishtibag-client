export interface NavLinkItem {
  label: string;
  href: string;
}

export const navLinks: NavLinkItem[] = [
  { label: "হোম", href: "/" },
  { label: "সব পণ্য", href: "/shop" },
  { label: "আম", href: "/categories/mango" },
  { label: "খেজুরের গুড়", href: "/categories/khejur-gur" },
  { label: "মধু", href: "/categories/modhu" },
  { label: "অফার", href: "/offers" },
  { label: "অর্ডার ট্র্যাক", href: "/track-order" },
  { label: "যোগাযোগ", href: "/contact" },
];
