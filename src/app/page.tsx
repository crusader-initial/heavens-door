import { prisma } from "@/lib/prisma";
import { PostCard } from "@/components/PostCard";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { Post } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function Home() {
  const posts = await prisma.post.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Hero Section */}
      <section className="text-center mb-12 space-y-4">
        <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl bg-gradient-to-r from-purple-600 to-pink-600 text-transparent bg-clip-text">
          Unleash Your Creativity
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          Draw, paint, or let AI inspire you. Share your masterpieces with the world.
        </p>
        <Link href="/create">
          <Button size="lg" className="mt-4">
            <Sparkles className="mr-2 h-4 w-4" /> Start Creating
          </Button>
        </Link>
      </section>

      {/* Gallery */}
      <section>
        <h2 className="text-2xl font-bold mb-6">Latest Community Works</h2>
        {posts.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg">
            <p className="text-gray-500">No artworks yet. Be the first to create one!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {posts.map((post: Post) => (
              <PostCard key={post.id} post={{
                ...post,
                createdAt: post.createdAt.toISOString()
              }} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
