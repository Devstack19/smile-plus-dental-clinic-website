import Link from "next/link";
export default function N() { return <div className="max-w-xl py-16"><h1 className="text-4xl">This record does not exist</h1><p className="mt-3 text-lg">It may have been deleted, or the address is wrong.</p><Link href="/admin" className="btn btn-metal mt-6">Go to the overview</Link></div>; }
