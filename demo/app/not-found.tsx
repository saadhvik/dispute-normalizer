import Link from "next/link";
import { WRAP } from "@/lib/site";

export default function NotFound() {
  return (
    <div className={`${WRAP} py-20`}>
      <h1 className="text-5xl font-black tracking-tight">Return to sender</h1>
      <p className="mt-4 text-lg text-soft">There is no page at this address.</p>
      <Link href="/" className="mt-4 inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-4">Go to the home page</Link>
    </div>
  );
}
