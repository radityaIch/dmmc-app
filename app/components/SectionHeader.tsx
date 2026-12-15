type SectionHeaderColor = "pink" | "yellow" | "blue" | "green";

export function SectionHeader({
  children,
  color = "pink",
  sub,
  className,
}: {
  children: React.ReactNode;
  color?: SectionHeaderColor;
  sub?: string;
  className?: string;
}) {
  return (
    <header className={`season-heading ${className ?? ""}`} data-accent={color}>
      <h2>{children}</h2>
      {sub && <p>{sub}</p>}
    </header>
  );
}
