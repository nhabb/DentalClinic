/** Inline error line for failed loads and submits. */
export function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-md border border-brick-200 bg-brick-50 px-3.5 py-2.5 text-sm text-brick-800">
      {message}
    </p>
  );
}
