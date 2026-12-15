import Link from "next/link";

type GlowButtonProps = {
  href: string;
  children: React.ReactNode;
  variant?: "green" | "pink" | "blue" | "gold";
  className?: string;
  onClick?: () => void;
};

export function GlowButton({
  href,
  children,
  variant = "green",
  className,
  onClick,
}: GlowButtonProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      data-variant={variant}
      className={`season-action ${className ?? ""}`}
    >
      {children}
    </Link>
  );
}
