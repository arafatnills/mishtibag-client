import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BellRing,
  Boxes,
  Flame,
  FolderTree,
  Gift,
  HelpCircle,
  Layers,
  LayoutDashboard,
  MessageSquare,
  Package,
  PackageCheck,
  PhoneMissed,
  Settings,
  ShoppingCart,
  Sparkles,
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
    title: "রিপোর্ট ও এক্সপোর্ট",
    url: `${prefix}/reports`,
    icon: BarChart3,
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
    title: "রিমাইন্ডার অনুরোধ",
    url: `${prefix}/notify-requests`,
    icon: BellRing,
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
    title: "পাইকারি মূল্য স্তর",
    url: `${prefix}/bulk-pricing`,
    icon: Layers,
  },
  {
    title: "কম্বো বান্ডেল",
    url: `${prefix}/bundles`,
    icon: Boxes,
  },
  {
    title: "ফ্ল্যাশ সেল",
    url: `${prefix}/flash-sales`,
    icon: Flame,
  },
  {
    title: "পণ্য সাজেশন (FBT)",
    url: `${prefix}/recommendations`,
    icon: Sparkles,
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
    title: "পণ্য প্রশ্ন ও উত্তর",
    url: `${prefix}/product-qa`,
    icon: HelpCircle,
  },
  {
    title: "গ্রাহক তালিকা",
    url: `${prefix}/customers`,
    icon: Users,
  },
  {
    title: "লয়্যালটি ও রেফারেল",
    url: `${prefix}/loyalty`,
    icon: Award,
  },
  {
    title: "অ্যাকাউন্ট ও পাসওয়ার্ড",
    url: `${prefix}/account`,
    icon: UserCog,
  },
];
