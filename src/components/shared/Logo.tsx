import Image from "next/image";
import Link from "next/link";

interface LogoProps {
  showWordmark?: boolean;
  showTagline?: boolean;
  size?: number;
  href?: string;
}

const Logo = ({
  showWordmark = true,
  showTagline = true,
  size = 44,
  href = "/",
}: LogoProps) => {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 shrink-0">
      <Image
        src="/logo.png"
        alt="Mishtibag Logo"
        width={size}
        height={size}
        className="rounded-full border border-border bg-white object-contain shadow-sm"
      />
      {showWordmark && (
        <div className="leading-tight">
          <span className="font-heading text-xl font-extrabold">
            <span className="text-[#BB020E]">Mishti</span>
            <span className="text-[#2D620B]">bag</span>
          </span>
          {showTagline && (
            <p className="hidden text-[0.6875rem] font-medium leading-snug text-muted-foreground sm:block">
              Pure Goodness, Naturally Yours
            </p>
          )}
        </div>
      )}
    </Link>
  );
};

export default Logo;
