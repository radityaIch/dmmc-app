type PageCardColor = "pink" | "yellow" | "blue" | "green";

export function PageCard({
  children,
  color = "pink",
  className,
}: {
  children: React.ReactNode;
  color?: PageCardColor;
  className?: string;
}) {
  return (
    <div
      data-accent={color}
      className={`season-panel w-full min-w-0${className ? " " + className : ""}`}
    >
      {children}
    </div>
  );
}
