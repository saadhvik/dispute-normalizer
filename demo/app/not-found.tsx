import Link from "next/link";
import { LINK, WRAP } from "@/lib/site";

export default function NotFound() {
  return (
    <div className={`${WRAP} py-20`}>
      <h1 className="text-[2.75rem] font-semibold tracking-[-0.02em]">Page not found</h1>
      <p className="mt-4 text-lg text-soft">There is no page at this address.</p>
      <Link href="/" className={`${LINK} mt-4`}>Go to the home page</Link>
    </div>
  );
}
