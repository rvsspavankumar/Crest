export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-16 text-warm-200 text-sm italic font-serif">
      {label}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="surface p-12 text-center">
      <h3 className="font-serif text-2xl mb-2 text-warm-50">{title}</h3>
      <p className="text-warm-200 text-sm mb-6 italic font-serif max-w-md mx-auto">
        {body}
      </p>
      {action}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="border border-red-900 bg-red-950/30 text-red-300 px-4 py-3 rounded text-sm mb-4">
      {message}
    </div>
  );
}
