import AnnouncementBar from "@/components/shared/AnnouncementBar";
import CartDrawer from "@/components/shared/CartDrawer";
import ConsentBanner from "@/components/shared/ConsentBanner";
import FloatingActions from "@/components/shared/FloatingActions";
import Footer from "@/components/shared/Footer";
import MetaPixelTracker from "@/components/shared/MetaPixelTracker";
import { MixedCartDialog } from "@/components/shared/MixedCartDialog";
import Navbar from "@/components/shared/nav/navbar";
import { SiteStatusGate } from "@/components/shared/SiteStatusGate";

const MarketingLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <SiteStatusGate>
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <MixedCartDialog />
      <FloatingActions />
      <ConsentBanner />
      <MetaPixelTracker />
    </SiteStatusGate>
  );
};

export default MarketingLayout;
