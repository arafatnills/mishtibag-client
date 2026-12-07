import AnnouncementBar from "@/components/shared/AnnouncementBar";
import CartDrawer from "@/components/shared/CartDrawer";
import ConsentBanner from "@/components/shared/ConsentBanner";
import FloatingActions from "@/components/shared/FloatingActions";
import Footer from "@/components/shared/Footer";
import MetaPixelTracker from "@/components/shared/MetaPixelTracker";
import Navbar from "@/components/shared/nav/navbar";

const MarketingLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <FloatingActions />
      <ConsentBanner />
      <MetaPixelTracker />
    </div>
  );
};

export default MarketingLayout;
