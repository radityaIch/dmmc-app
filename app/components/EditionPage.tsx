import "./edition.css";

export function EditionPage({ children }: { children: React.ReactNode }) {
  return (
    <main className="edition">
      <div className="edition-inner">{children}</div>
    </main>
  );
}

export function EditionTitle({
  children,
  description,
}: {
  children: React.ReactNode;
  description: string;
}) {
  return (
    <header className="edition-title">
      <h1>{children}</h1>
      <p>{description}</p>
    </header>
  );
}
