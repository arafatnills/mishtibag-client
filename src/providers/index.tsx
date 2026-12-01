import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import QueryProvider from "./query.provider";

const Providers = ({ children }: { children: React.ReactNode }) => {
  return (
    <QueryProvider>
      <TooltipProvider>
        <Toaster position="bottom-right" richColors />
        {children}
      </TooltipProvider>
    </QueryProvider>
  );
};

export default Providers;
