import "./globals.css";
export const metadata = { title: "Page not found" };
export default function GlobalNotFound() {
  return <html lang="en"><body><main className="wrap py-28"><h1 className="text-5xl">This page does not exist</h1><p className="mt-4 text-xl">The address may be old or mistyped.</p><a href="/" className="btn btn-metal mt-8">Go to the home page</a></main></body></html>;
}
