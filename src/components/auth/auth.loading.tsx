import { LoaderIcon } from "lucide-react";

const AuthLoading = ({
  label = "verifying account...",
}: {
  label?: string;
}) => {
  return (
    <div className="flex h-screen items-center justify-center gap-2 bg-white text-lg font-semibold text-muted-foreground">
      <LoaderIcon className="animate-spin" /> {label}
    </div>
  );
};

export default AuthLoading;
