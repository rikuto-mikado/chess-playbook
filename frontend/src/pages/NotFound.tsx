import { href } from "../hooks/useHashRoute";

export function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="font-mono text-5xl font-bold text-zinc-700">??</p>
      <h1 className="mt-4 text-xl font-bold text-white">That square is empty</h1>
      <p className="mt-2 text-zinc-400">The page you're looking for doesn't exist.</p>
      <a href={href.home()} className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-emerald-600 px-4 font-semibold text-white hover:bg-emerald-500">
        Back home
      </a>
    </div>
  );
}
