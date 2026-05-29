export function Placeholder({ title, subtitle, body }: { title: string; subtitle: string; body: string }) {
  return (
    <div>
      <header className="mb-8">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">{subtitle}</p>
        <h1 className="mt-2 font-serif text-4xl text-foreground">{title}</h1>
      </header>
      <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
        <p className="mx-auto max-w-lg text-sm text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}
