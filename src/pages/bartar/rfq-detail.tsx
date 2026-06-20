import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useLocation, useParams } from "wouter";
import { customFetch } from "@workspace/api-client-react";
import { ArrowLeft, Trash2, Send, Handshake } from "lucide-react";
import { useState } from "react";

export default function RfqDetailPage() {
  const params = useParams();
  const rfqId = params.id;
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [selectedOfferId, setSelectedOfferId] = useState("");
  const [showCreateDeal, setShowCreateDeal] = useState(false);
  const [agreedPrice, setAgreedPrice] = useState("");

  const { data: rfq, isLoading } = useQuery({
    queryKey: ["rfq", rfqId],
    queryFn: async () => {
      const res = await customFetch<any>(`/api/v1/bartar/rfq/${rfqId}`);
      return res;
    },
    enabled: !!rfqId,
  });

  const { data: matches } = useQuery({
    queryKey: ["rfq-matches", rfqId],
    queryFn: async () => {
      const res = await customFetch<any>(`/api/v1/bartar/rfq/${rfqId}/matches`);
      return res;
    },
    enabled: !!rfqId,
  });

  const cancelRfq = useMutation({
    mutationFn: async (reason: string) => {
      return customFetch<any>(`/api/v1/bartar/rfq/${rfqId}/cancel`, {
        method: "PATCH",
        body: JSON.stringify({ reason }),
      });
    },
    onSuccess: () => {
      toast.success("RFQ cancelled");
      queryClient.invalidateQueries({ queryKey: ["rfq", rfqId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createDeal = useMutation({
    mutationFn: async () => {
      return customFetch<any>("/api/v1/bartar/deals", {
        method: "POST",
        body: JSON.stringify({ rfqId, offerId: selectedOfferId, agreedPricePerKg: Number(agreedPrice), quantityKg: rfq?.quantityKg }),
      });
    },
    onSuccess: (deal) => {
      toast.success("Deal created");
      setLocation(`/bartar/deals/${deal.id}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const statusColors: Record<string, string> = {
    OPEN: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    MATCHING: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    NEGOTIATING: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    CLOSED_DEAL: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
    EXPIRED: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
    CANCELLED: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  };

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-32" /></div>;
  if (!rfq) return <div className="text-center py-16"><p className="text-xl font-medium">RFQ not found</p></div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/bartar/rfq")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-display font-bold">{rfq.commodityName}</h1>
            <Badge className={statusColors[rfq.status]}>{rfq.status}</Badge>
          </div>
        </div>
        {rfq.status === "OPEN" && (
          <Button variant="destructive" size="sm" onClick={() => cancelRfq.mutate("Cancelled by buyer")}>
            <Trash2 className="h-4 w-4 mr-2" />Cancel RFQ
          </Button>
        )}
      </div>

      <Card>
        <CardHeader><CardTitle>RFQ Details</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <div><span className="text-muted-foreground">Quantity:</span> <span className="font-medium">{rfq.quantityKg?.toLocaleString()} kg</span></div>
            <div><span className="text-muted-foreground">Price ceiling:</span> <span className="font-medium">{rfq.currency} {rfq.priceCeiling?.toLocaleString()}/kg</span></div>
            {rfq.gradePreference && <div><span className="text-muted-foreground">Grade:</span> <span className="font-medium">{rfq.gradePreference}</span></div>}
            {rfq.deliveryState && <div><span className="text-muted-foreground">Delivery state:</span> <span className="font-medium">{rfq.deliveryState}</span></div>}
            {rfq.requiredBy && <div><span className="text-muted-foreground">Required by:</span> <span className="font-medium">{new Date(rfq.requiredBy).toLocaleDateString()}</span></div>}
            {rfq.expiresAt && <div><span className="text-muted-foreground">Expires:</span> <span className="font-medium">{new Date(rfq.expiresAt).toLocaleDateString()}</span></div>}
          </div>
          {rfq.deliveryAddress && (
            <div className="mt-4"><span className="text-muted-foreground">Delivery address:</span> <p className="mt-1">{rfq.deliveryAddress}</p></div>
          )}
        </CardContent>
      </Card>

      {rfq.status === "MATCHING" && (
        <Card>
          <CardHeader><CardTitle>Matched Offers</CardTitle></CardHeader>
          <CardContent>
            {matches?.length > 0 ? (
              <div className="space-y-4">
                {matches.map((m: any) => (
                  <div key={m.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">Offer {m.offerId.substring(0, 8)}...</p>
                      <p className="text-sm text-muted-foreground">Score: {m.matchScore}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => { setSelectedOfferId(m.offerId); setShowCreateDeal(true); }}>
                        <Handshake className="h-4 w-4 mr-2" />Create Deal
                      </Button>
                    </div>
                  </div>
                ))}
                {showCreateDeal && selectedOfferId && (
                  <div className="space-y-3 pt-2 border-t">
                    <div>
                      <label className="text-sm font-medium">Agreed Price per kg ({rfq?.currency || "NGN"})</label>
                      <input
                        type="number"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        placeholder="Enter agreed price"
                        value={agreedPrice}
                        onChange={(e) => setAgreedPrice(e.target.value)}
                      />
                    </div>
                    <Button className="w-full bg-secondary text-secondary-foreground" onClick={() => createDeal.mutate()} disabled={!agreedPrice || createDeal.isPending}>
                      <Send className="h-4 w-4 mr-2" />
                      {createDeal.isPending ? "Creating..." : "Confirm Deal"}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">No matches yet. Suppliers will be matched shortly.</p>
            )}
          </CardContent>
        </Card>
      )}

      {(rfq.status === "NEGOTIATING" || rfq.status === "CLOSED_DEAL") && (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            <p>This RFQ is currently in negotiation. Track the deal on the deals page.</p>
            <Button className="mt-4" onClick={() => setLocation("/bartar/deals")}>View Deals</Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
