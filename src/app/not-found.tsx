import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PackageSearch } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center">
        <PackageSearch className="size-16 text-muted-foreground/20 mx-auto mb-4" />
        <h1 className="text-3xl font-bold mb-2">404</h1>
        <h2 className="text-lg font-medium mb-1">Page not found</h2>
        <p className="text-muted-foreground mb-6">The page you're looking for doesn't exist.</p>
        <Button asChild>
          <Link href="/marketplace">Back to Marketplace</Link>
        </Button>
      </div>
    </div>
  );
}
