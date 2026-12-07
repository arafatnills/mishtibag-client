import { LoginForm } from "@/components/forms/LoginForm";

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-brand-green-tint p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <LoginForm />
    </div>
  );
}
