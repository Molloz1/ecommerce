import { Star, CheckCircle } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

interface ReviewItem {
  id: string;
  rating: number;
  comment: string | null;
  title: string | null;
  isVerifiedPurchase: boolean | null;
  helpfulCount: number | null;
  createdAt: Date | null;
  buyerName: string | null;
}

interface ReviewListProps {
  reviews: ReviewItem[];
  productRating: number;
  totalReviews: number;
}

export function ReviewList({ reviews, productRating, totalReviews }: ReviewListProps) {
  return (
    <div>
      <div className="flex items-center gap-6 mb-8">
        <div>
          <h2 className="text-xl font-semibold">Customer Reviews</h2>
          <p className="text-sm text-muted-foreground">{totalReviews} reviews</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`size-5 ${star <= Math.round(productRating) ? "fill-primary text-primary" : "text-muted-foreground/20"}`}
              />
            ))}
          </div>
          <span className="text-2xl font-bold">{productRating.toFixed(1)}</span>
        </div>
      </div>

      <div className="space-y-6">
        {reviews.map((r, i) => (
          <div key={r.id}>
            <div className="space-y-2">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium">{r.buyerName ?? "Anonymous"}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`size-3 ${star <= r.rating ? "fill-primary text-primary" : "text-muted-foreground/20"}`}
                        />
                      ))}
                    </div>
                    {r.isVerifiedPurchase && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <CheckCircle className="size-3 text-primary" /> Verified purchase
                      </span>
                    )}
                  </div>
                </div>
                {r.createdAt && (
                  <span className="text-xs text-muted-foreground">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </span>
                )}
              </div>

              {r.title && <p className="font-medium text-sm">{r.title}</p>}
              {r.comment && <p className="text-sm text-muted-foreground leading-relaxed">{r.comment}</p>}
            </div>
            {i < reviews.length - 1 && <Separator className="mt-6" />}
          </div>
        ))}
      </div>
    </div>
  );
}
