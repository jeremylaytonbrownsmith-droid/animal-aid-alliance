import Image from "next/image";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-[88vh] flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-7 shadow-md shadow-brand-teal/5 sm:p-9">
        <div className="flex flex-col items-center text-center">
          <Image src="/brand/logo.png" alt="Animal Aid Alliance" width={80} height={80} className="h-20 w-20" />
          <p className="mt-4 text-sm font-semibold text-brand-teal">Animal Aid Alliance</p>
          <h1 className="mt-1 text-3xl font-bold text-neutral-900">Welcome back</h1>
          <p className="mt-2 text-base text-neutral-600">Sign in to see who&rsquo;s in your care today.</p>
        </div>

        {error && (
          <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <form action="/api/auth/login" method="POST" className="mt-7 space-y-5">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-neutral-800">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-3 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-neutral-800">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-3 text-base text-neutral-900 transition duration-150 focus:border-brand-teal-bright focus:outline-none focus:ring-3 focus:ring-brand-teal-bright/20"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-brand-pink px-4 py-3 text-base font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-pink-dark hover:shadow-md active:translate-y-0"
          >
            Sign in
          </button>
        </form>
      </div>
      <p className="mt-6 text-center text-sm text-neutral-600">Thank you for everything you do for them.</p>
    </main>
  );
}
