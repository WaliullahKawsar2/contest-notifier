import Dashboard from "../dashboard";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; setup?: string }>;
}) {
  const p = await searchParams;
  return (
    <Dashboard
      error={
        p.error
          ? "Sign-in failed or your account is not approved."
          : p.setup
            ? "Sign-in configuration is incomplete."
            : ""
      }
    />
  );
}
