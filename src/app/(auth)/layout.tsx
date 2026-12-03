import Link from "next/link";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-md flex-col px-6 py-10">
      <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-[-0.2px]">
        <span aria-hidden="true" className="size-4 rounded-[4px] bg-primary" />
        Sportbnk
      </Link>
      {children}
    </div>
  );
}
