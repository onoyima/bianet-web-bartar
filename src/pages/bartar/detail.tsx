import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useGetBartarListing, useInitBartarEscrow, getGetBartarListingQueryKey, customFetch } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ShieldCheck, FileText, Scale, HandshakeIcon, MessageSquare, ChevronLeft, ChevronRight, ImageIcon, Star } from "lucide-react";
import { Link } from "wouter";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function BartarDetail() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const { data: listing, isLoading } = useGetBartarListing(id!, { query: { enabled: !!id, queryKey: getGetBartarListingQueryKey(id!) } });
  const escrowMutation = useInitBartarEscrow();
  
  const [orderQuantity, setOrderQuantity] = useState("1");
  const [pin, setPin] = useState("");
  const [isOrdering, setIsOrdering] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Image gallery
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const imageUrls = listing?.imageUrls ?? [];

  // Negotiation state
  const [negotiations, setNegotiations] = useState<any[]>([]);
  const [loadingNegotiations, setLoadingNegotiations] = useState(false);
  const [negotiateOpen, setNegotiateOpen] = useState(false);
  const [offeredPrice, setOfferedPrice] = useState("");
  const [offeredQty, setOfferedQty] = useState("");
  const [negMsg, setNegMsg] = useState("");
  const [submittingNeg, setSubmittingNeg] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!id) return;
    setReviewsLoading(true);
    customFetch<{ data: any[] }>(`/api/v1/reviews/${id}`)
      .then((res) => setReviews(res.data ?? []))
      .catch(() => {})
      .finally(() => setReviewsLoading(false));
  }, [id]);

  const handleSubmitReview = async () => {
    if (reviewRating === 0) return;
    setSubmittingReview(true);
    try {
      await customFetch("/api/v1/reviews", {
        method: "POST",
        body: JSON.stringify({ listingId: id, rating: reviewRating, comment: reviewComment || undefined }),
      });
      toast({ title: "Review submitted", description: "Thank you for your feedback!" });
      setReviewRating(0);
      setReviewComment("");
      const res = await customFetch<{ data: any[] }>(`/api/v1/reviews/${id}`);
      setReviews(res.data ?? []);
    } catch (err: any) {
      toast({ title: "Failed to submit review", description: err.data?.error ?? err.message, variant: "destructive" });
    } finally {
      setSubmittingReview(false);
    }
  };

  useEffect(() => {
    if (!id || !isAuthenticated) return;
    setLoadingNegotiations(true);
    customFetch<{ data: any[] }>("/api/v1/bartar/negotiations")
      .then((res) => setNegotiations((res.data || []).filter((n: any) => n.listingId === id)))
      .catch(() => {})
      .finally(() => setLoadingNegotiations(false));
  }, [id, isAuthenticated]);

  const handleNegotiate = async () => {
    if (!offeredPrice || !offeredQty) return;
    setSubmittingNeg(true);
    try {
      const result = await customFetch<any>(`/api/v1/bartar/listings/${id}/negotiate`, {
        method: "POST",
        body: JSON.stringify({ offeredPrice: Number(offeredPrice), offeredQuantity: Number(offeredQty), message: negMsg || undefined }),
      });
      setNegotiations((prev) => [result, ...prev.filter((n: any) => n.id !== result.id)]);
      setNegotiateOpen(false);
      toast({ title: "Offer sent", description: "Your counter-offer has been submitted to the seller." });
    } catch (err: any) {
      toast({ title: "Failed to send offer", description: err.data?.error ?? err.message, variant: "destructive" });
    } finally {
      setSubmittingNeg(false);
    }
  };

  const handleNegotiationAction = async (negId: string, action: "accept" | "reject") => {
    try {
      const updated = await customFetch<any>(`/api/v1/bartar/negotiations/${negId}/${action}`, {
        method: "POST",
      });
      setNegotiations((prev) => prev.map((n: any) => (n.id === negId ? updated : n)));
      toast({ title: action === "accept" ? "Offer accepted" : "Offer rejected", description: action === "accept" ? "The counter-offer has been accepted." : "The counter-offer has been rejected." });
    } catch (err: any) {
      toast({ title: "Action failed", description: err.data?.error ?? err.message, variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <Skeleton className="h-[200px] w-full rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-64 rounded-xl col-span-2" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold">Commodity not found</h2>
        <Link href="/bartar" className="text-primary hover:underline mt-4 inline-block">Return to Exchange</Link>
      </div>
    );
  }

  const handleEscrow = async () => {
    if (!pin || pin.length < 4) {
      toast({ title: "PIN required", description: "Please enter your transaction PIN to initialize escrow", variant: "destructive" });
      return;
    }

    setIsOrdering(true);
    try {
      await escrowMutation.mutateAsync({
        data: {
          listingId: listing.id,
          quantityTons: orderQuantity,
          pin
        } as any
      });
      
      toast({ title: "Escrow Initialized", description: "Trade contract generation started." });
      setIsDialogOpen(false);
      setLocation(`/dashboard`); 
    } catch (err: any) {
      toast({ title: "Failed to initialize escrow", description: err.message, variant: "destructive" });
    } finally {
      setIsOrdering(false);
    }
  };

  const totalPrice = Number(listing.price) * Number(orderQuantity);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Link href="/bartar" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Exchange
      </Link>

      {/* Image Gallery */}
      <div className="relative w-full h-[300px] md:h-[400px] rounded-xl overflow-hidden bg-muted">
        {imageUrls.length > 0 ? (
          <>
            <img
              src={imageUrls[currentImageIndex]}
              alt={`${listing.commodity} image ${currentImageIndex + 1}`}
              className="w-full h-full object-cover"
            />
            {imageUrls.length > 1 && (
              <>
                <button
                  onClick={() => setCurrentImageIndex((prev) => (prev === 0 ? imageUrls.length - 1 : prev - 1))}
                  className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-colors"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  onClick={() => setCurrentImageIndex((prev) => (prev === imageUrls.length - 1 ? 0 : prev + 1))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-colors"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2">
                  {imageUrls.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentImageIndex(idx)}
                      className={`h-2 w-2 rounded-full transition-colors ${
                        idx === currentImageIndex ? "bg-white" : "bg-white/50"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <ImageIcon className="h-16 w-16 mb-2" />
            <span className="text-sm">No images available</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <div>
            <h1 className="text-4xl font-display font-bold text-foreground uppercase tracking-tight">{listing.commodity}</h1>
            <div className="flex items-center gap-4 text-muted-foreground mt-2 text-sm">
              <span>{listing.originCountry || "Nigeria"}</span>
              <span>•</span>
              <span className="flex items-center gap-1"><Scale className="h-4 w-4"/> {listing.quantity} {listing.unit} Available</span>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Specifications</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Quality Grade</dt>
                  <dd className="font-medium mt-1">{listing.qualityGrade || "Standard"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Moisture Level</dt>
                  <dd className="font-medium mt-1">{listing.moistureLevel || "N/A"}</dd>
                </div>
                <div className="sm:col-span-2 pt-4 border-t border-border">
                  <dt className="text-muted-foreground mb-2">Additional Terms</dt>
                  <dd className="font-medium whitespace-pre-wrap">{listing.description || "None provided."}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {/* Negotiations Section */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <HandshakeIcon className="h-5 w-5 text-secondary" />
                  Negotiations & Offers
                </CardTitle>
                <CardDescription>Counter-offers between buyer and seller</CardDescription>
              </div>
              {isAuthenticated && (
                <Dialog open={negotiateOpen} onOpenChange={setNegotiateOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline" className="whitespace-nowrap">
                      <MessageSquare className="h-4 w-4 mr-1" />
                      Make Offer
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Submit Counter-Offer</DialogTitle>
                      <DialogDescription>
                        Propose your own price and quantity for this listing.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                      <div className="space-y-2">
                        <Label>Offered Price (per {listing.unit})</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder={listing.price}
                          value={offeredPrice}
                          onChange={(e) => setOfferedPrice(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Offered Quantity ({listing.unit})</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder={listing.quantity}
                          value={offeredQty}
                          onChange={(e) => setOfferedQty(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Message (optional)</Label>
                        <Textarea
                          className="min-h-[80px]"
                          placeholder="Add a note to your offer..."
                          value={negMsg}
                          onChange={(e) => setNegMsg(e.target.value)}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setNegotiateOpen(false)}>Cancel</Button>
                      <Button onClick={handleNegotiate} disabled={submittingNeg || !offeredPrice || !offeredQty}>
                        {submittingNeg ? "Sending..." : "Submit Offer"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </CardHeader>
            <CardContent>
              {loadingNegotiations ? (
                <div className="text-center py-6 text-sm text-muted-foreground">Loading offers...</div>
              ) : negotiations.length === 0 ? (
                <div className="text-center py-6 text-sm text-muted-foreground">No offers yet. Click "Make Offer" to negotiate.</div>
              ) : (
                <div className="space-y-3">
                  {negotiations.map((neg: any) => (
                    <div key={neg.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg border border-border">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">
                            {neg.currency || "NGN"} {Number(neg.offeredPrice).toLocaleString()} / {listing.unit}
                          </span>
                          <span className="text-xs text-muted-foreground">x {neg.offeredQuantity}</span>
                          <Badge variant={neg.status === "PENDING" ? "outline" : neg.status === "ACCEPTED" ? "default" : "destructive"} className="text-xs">
                            {neg.status}
                          </Badge>
                        </div>
                        {neg.message && <p className="text-xs text-muted-foreground mt-1 truncate">{neg.message}</p>}
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Initiated: {new Date(neg.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      {neg.status === "PENDING" && neg.targetId && isAuthenticated && (
                        <div className="flex gap-1 shrink-0 ml-2">
                          <Button size="sm" variant="default" className="h-7 text-xs" onClick={() => handleNegotiationAction(neg.id, "accept")}>
                            Accept
                          </Button>
                          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleNegotiationAction(neg.id, "reject")}>
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Reviews Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Reviews & Ratings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 p-4 bg-muted/30 rounded-lg border">
                <h4 className="font-medium text-sm">Write a Review</h4>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button key={star} type="button" onClick={() => setReviewRating(star)} className="p-0.5">
                      <Star className={`h-5 w-5 ${star <= reviewRating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`} />
                    </button>
                  ))}
                </div>
                <Textarea
                  placeholder="Share your experience with this listing..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="min-h-[80px]"
                />
                <Button size="sm" onClick={handleSubmitReview} disabled={reviewRating === 0 || submittingReview}>
                  {submittingReview ? "Submitting..." : "Submit Review"}
                </Button>
              </div>

              {reviewsLoading ? (
                <div className="text-sm text-muted-foreground text-center py-4">Loading reviews...</div>
              ) : reviews.length === 0 ? (
                <div className="text-sm text-muted-foreground text-center py-4">No reviews yet. Be the first to review!</div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((r: any) => (
                    <div key={r.id} className="p-3 border rounded-lg">
                      <div className="flex items-center gap-1 mb-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className={`h-4 w-4 ${s <= r.rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`} />
                        ))}
                      </div>
                      {r.comment && <p className="text-sm text-foreground">{r.comment}</p>}
                      <p className="text-xs text-muted-foreground mt-1">{new Date(r.createdAt).toLocaleDateString()}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="sticky top-6 border-secondary/20 shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl font-bold text-foreground">
                {listing.currency || "NGN"} {Number(listing.price).toLocaleString()}
                <span className="text-sm font-normal text-muted-foreground"> / {listing.unit}</span>
              </CardTitle>
              <CardDescription>
                Seller ID: {listing.sellerId.substring(0, 8)}...
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              
              <div className="space-y-3">
                <Label>Quantity ({listing.unit})</Label>
                <Input 
                  type="number" 
                  min="1" 
                  max={listing.quantity} 
                  value={orderQuantity} 
                  onChange={(e) => setOrderQuantity(e.target.value)} 
                />
                <div className="text-sm text-muted-foreground flex justify-between">
                  <span>Gross Contract Value:</span>
                  <span className="font-semibold text-foreground">{listing.currency || "NGN"} {totalPrice.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-secondary/10 p-4 rounded-lg">
                <FileText className="h-5 w-5 text-secondary shrink-0 mt-0.5" />
                <p className="text-xs text-secondary-foreground">
                  Initializing trade will generate a binding digital contract. Escrow deposit required upon signing.
                </p>
              </div>

              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full text-base h-12 bg-secondary text-secondary-foreground hover:bg-secondary/90" disabled={Number(orderQuantity) <= 0 || Number(orderQuantity) > Number(listing.quantity)}>
                    Initialize Escrow Trade
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Confirm Trade Terms</DialogTitle>
                    <DialogDescription>
                      Initialize escrow for {orderQuantity} {listing.unit} of {listing.commodity}. 
                      A contract will be drafted.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Transaction PIN</Label>
                      <Input 
                        type="password" 
                        maxLength={6} 
                        placeholder="Enter your 4-6 digit PIN" 
                        value={pin}
                        onChange={(e) => setPin(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">Required to authorize contract drafting.</p>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleEscrow} disabled={isOrdering} className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
                      {isOrdering ? "Processing..." : "Generate Contract"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}