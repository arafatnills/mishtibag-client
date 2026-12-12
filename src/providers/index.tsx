import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/lib/i18n";
import QueryProvider from "./query.provider";
import { SiteConfigProvider } from "./site-config.provider";

const Providers = ({ children }: { children: React.ReactNode }) => {
  return (
    <LanguageProvider>
      <QueryProvider>
        <SiteConfigProvider>
          <TooltipProvider>
            <Toaster position="top-right" richColors />
            {children}
          </TooltipProvider>
        </SiteConfigProvider>
      </QueryProvider>
    </LanguageProvider>
  );
};

export default Providers;
