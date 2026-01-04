import Link from "next/link";
import { Button } from "@/components/ui/button";

export function Header() {
  return (
    <header className="border-b">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 text-transparent bg-clip-text">
          Heavens Door
        </Link>
        <nav className="flex gap-4">
          <Link href="/">
            <Button variant="ghost">Community</Button>
          </Link>
          <Link href="/create">
            <Button>Start Creating</Button>
          </Link>
        </nav>
      </div>
    </header>
  );
}
