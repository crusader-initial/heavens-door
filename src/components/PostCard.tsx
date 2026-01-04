"use client";

import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface Post {
  id: number;
  title: string | null;
  imageUrl: string;
  author: string;
  likes: number;
  createdAt: string;
}

export function PostCard({ post }: { post: Post }) {
  const [likes, setLikes] = useState(post.likes);
  const [isLiking, setIsLiking] = useState(false);

  const handleLike = async () => {
    if (isLiking) return;
    setIsLiking(true);
    try {
      const res = await fetch(`/api/posts/${post.id}/like`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setLikes(data.likes);
      }
    } catch (error) {
      toast.error("Failed to like");
    } finally {
      setIsLiking(false);
    }
  };

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      <div className="aspect-video relative overflow-hidden bg-gray-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img 
          src={post.imageUrl} 
          alt={post.title || "Artwork"} 
          className="w-full h-full object-cover"
        />
      </div>
      <CardHeader className="p-4 pb-2">
        <CardTitle className="text-lg truncate">{post.title || "Untitled"}</CardTitle>
        <p className="text-sm text-gray-500">by {post.author}</p>
      </CardHeader>
      <CardFooter className="p-4 pt-0 flex justify-between items-center">
        <Button variant="ghost" size="sm" onClick={handleLike} disabled={isLiking}>
          <Heart className={`h-4 w-4 mr-1 ${isLiking ? "animate-pulse" : ""}`} fill={likes > post.likes ? "red" : "none"} stroke={likes > post.likes ? "red" : "currentColor"} />
          {likes}
        </Button>
        <span className="text-xs text-gray-400">
          {new Date(post.createdAt).toLocaleDateString()}
        </span>
      </CardFooter>
    </Card>
  );
}
