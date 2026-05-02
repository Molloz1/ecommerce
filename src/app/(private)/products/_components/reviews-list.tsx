import { Star, BadgeCheck } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { formatDistanceToNow } from "date-fns"

interface ReviewData {
  id: string
  rating: number
  comment: string | null
  title: string | null
  isVerifiedPurchase: boolean
  helpfulCount: number
  createdAt: Date
  buyerName: string | null
  buyerImage: string | null
}

interface Props {
  reviews: ReviewData[]
  productId: string
  totalReviews: number
  rating: number
}

export function ReviewsList({ reviews, totalReviews, rating }: Props) {
  return (
    <section>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold">Customer Reviews</h2>
          <p className="text-sm text-muted-foreground">{totalReviews} reviews</p>
        </div>
        {totalReviews > 0 && (
          <div className="flex items-center gap-2">
            <div className="flex">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`size-5 ${star <= Math.round(rating) ? "fill-primary text-primary" : "text-muted"}`}
                />
              ))}
            </div>
            <span className="text-2xl font-bold">{rating.toFixed(1)}</span>
          </div>
        )}
      </div>

      {reviews.length === 0 ? (
        <div className="text-center py-12 border rounded-xl bg-muted/20">
          <span className="text-4xl mb-3 block">💬</span>
          <p className="text-muted-foreground">No reviews yet. Be the first to review!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {reviews.map((r) => (
            <div key={r.id} className="border rounded-xl p-5 bg-card">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center gap-3">
                  <Avatar className="size-9">
                    <AvatarImage src={r.buyerImage ?? undefined} />
                    <AvatarFallback className="text-xs">
                      {r.buyerName?.charAt(0).toUpperCase() ?? "?"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium">{r.buyerName ?? "Anonymous"}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`size-3.5 ${star <= r.rating ? "fill-primary text-primary" : "text-muted"}`}
                      />
                    ))}
                  </div>
                  {r.isVerifiedPurchase && (
                    <Badge variant="outline" className="text-xs gap-1 py-0">
                      <BadgeCheck className="size-3 text-primary" />
                      Verified
                    </Badge>
                  )}
                </div>
              </div>

              {r.title && <h4 className="font-semibold text-sm mb-1">{r.title}</h4>}
              {r.comment && <p className="text-sm text-muted-foreground leading-relaxed">{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}