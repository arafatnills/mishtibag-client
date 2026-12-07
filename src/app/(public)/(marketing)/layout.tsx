import AnnouncementBar from "@/components/shared/AnnouncementBar";
import CartDrawer from "@/components/shared/CartDrawer";
import ConsentBanner from "@/components/shared/ConsentBanner";
import FloatingActions from "@/components/shared/FloatingActions";
import Footer from "@/components/shared/Footer";
import MetaPixelTracker from "@/components/shared/MetaPixelTracker";
import MobileBottomBar from "@/components/shared/MobileBottomBar";
import Navbar from "@/components/shared/nav/navbar";

const MarketingLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex min-h-screen flex-col pb-16 lg:pb-0">
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <FloatingActions />
      <MobileBottomBar />
      <ConsentBanner />
      <MetaPixelTracker />
    </div>
  );
};

export default MarketingLayout;
