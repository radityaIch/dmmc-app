export function PageWrapper({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <main
      className={`season-pages relative mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-16 flex flex-col gap-6${className ? " " + className : ""}`}
    >
      {children}
    </main>
  );
}
