import {
  Activity,
  Bell,
  FolderTree,
  Gift,
  LayoutDashboard,
  MessageSquare,
  Package,
  PackageCheck,
  PhoneMissed,
  Settings,
  ShoppingCart,
  Truck,
  UserCog,
  Users,
} from "lucide-react";

const prefix = "/admin";

export const adminRoute = [
  {
    title: "ড্যাশবোর্ড",
    url: `${prefix}`,
    icon: LayoutDashboard,
  },
  {
    title: "অর্ডারসমূহ",
    url: `${prefix}/orders`,
    icon: ShoppingCart,
  },
  {
    title: "Steadfast কুরিয়ার",
    url: `${prefix}/courier`,
    icon: PackageCheck,
  },
  {
    title: "অসম্পূর্ণ অর্ডার",
    url: `${prefix}/abandoned-carts`,
    icon: PhoneMissed,
  },
  {
    title: "পণ্য ব্যবস্থাপনা",
    url: `${prefix}/products`,
    icon: Package,
  },
  {
    title: "ক্যাটাগরি",
    url: `${prefix}/categories`,
    icon: FolderTree,
  },
  {
    title: "অফার ও কুপন",
    url: `${prefix}/offers`,
    icon: Gift,
  },
  {
    title: "ডেলিভারি চার্জ",
    url: `${prefix}/delivery`,
    icon: Truck,
  },
  {
    title: "অর্ডার অ্যালার্ট",
    url: `${prefix}/alerts`,
    icon: Bell,
  },
  {
    title: "Facebook Pixel",
    url: `${prefix}/pixel`,
    icon: Activity,
  },
  {
    title: "ব্যানার ও সেটিংস",
    url: `${prefix}/settings`,
    icon: Settings,
  },
  {
    title: "রিভিউ ও বার্তা",
    url: `${prefix}/engagement`,
    icon: MessageSquare,
  },
  {
    title: "গ্রাহক তালিকা",
    url: `${prefix}/customers`,
    icon: Users,
  },
  {
    title: "অ্যাকাউন্ট ও পাসওয়ার্ড",
    url: `${prefix}/account`,
    icon: UserCog,
  },
];
