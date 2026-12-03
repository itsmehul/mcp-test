import Link from "next/link";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-md flex-col px-6 py-10">
      <Link href="/" className="font-heading text-3xl tracking-tight">
        Sportbnk
      </Link>
      {children}
    </div>
  );
}
