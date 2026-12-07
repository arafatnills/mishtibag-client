import { LoginForm } from "@/components/forms/LoginForm";

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-gradient-to-br from-[#FFF8EC] via-white to-[#FDECEE] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <LoginForm />
    </div>
  );
}
