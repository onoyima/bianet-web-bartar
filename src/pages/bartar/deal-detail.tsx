import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useParams, useLocation } from "wouter";
import { customFetch } from "@workspace/api-client-react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, CheckCircle2, XCircle, Truck, Send, FileText, AlertTriangle } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

const STATUS_FLOW = [
  "NEGOTIATING",
  "CONTRACT_SENT",
  "SIGNED",
  "DEPOSIT_PAID",
  "IN_TRANSIT",
  "DELIVERED",
  "COMPLETED",
];

const STATUS_COLORS: Record<string, string> = {
  NEGOTIATING: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  CONTRACT_SENT: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  SIGNED: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  DEPOSIT_PAID: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200",
  IN_TRANSIT: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200",
  DELIVERED: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  COMPLETED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  DISPUTED: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  CANCELLED: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
};

export default function DealDetailPage() {
  const params = useParams();
  const dealId = params.id;
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");

  const { data: deal, isLoading } = useQuery({
    queryKey: ["deal", dealId],
    queryFn: async () => {
      const res = await customFetch<any>("/api/v1/bartar/deals/" + dealId);
      return res;
    },
    enabled: !!dealId,
  });

  const transition = useMutation({
    mutationFn: async (status: string) => {
      const res = await customFetch<any>("/api/v1/bartar/deals/" + dealId + "/status", {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error(await res.text());
      return res;
    },
    onSuccess: () => {
      toast.success("Deal status updated");
      queryClient.invalidateQueries({ queryKey: ["deal", dealId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const disputeMutation = useMutation({
    mutationFn: async () => {
      const res = await customFetch<any>("/api/v1/bartar/deals/" + dealId + "/status", {
        method: "PATCH",
        body: JSON.stringify({ status: "DISPUTED", notes: disputeReason.trim() }),
      });
      if (!res.ok) throw new Error(await res.text());
      return res;
    },
    onSuccess: () => {
      toast.success("Dispute raised. Our team will review within 24-48 hours.");
      setDisputeOpen(false);
      queryClient.invalidateQueries({ queryKey: ["deal", dealId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const signDeal = useMutation({
    mutationFn: async () => {
      const res = await customFetch<any>("/api/v1/bartar/deals/" + dealId + "/sign", { method: "POST" });
      if (!res.ok) throw new Error(await res.text());
      return res;
    },
    onSuccess: () => {
      toast.success("Contract signed");
      queryClient.invalidateQueries({ queryKey: ["deal", dealId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-64" /></div>;
  if (!deal) return <div className="text-center py-16"><p className="text-xl font-medium">Deal not found</p></div>;

  const currentIdx = STATUS_FLOW.indexOf(deal.status);
  const isBuyer = user?.sub === deal.buyerId;
  const isSeller = user?.sub === deal.sellerId;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/bartar/deals")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-display font-bold">{deal.commodityName}</h1>
            <Badge className={STATUS_COLORS[deal.status]}>{deal.status}</Badge>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto py-2">
        {STATUS_FLOW.map((s, i) => (
          <div key={s} className="flex items-center">
            <div className={"flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap " + (i <= currentIdx ? "bg-secondary/20 text-secondary-foreground" : "bg-muted text-muted-foreground")}>
              {i < currentIdx ? <CheckCircle2 className="h-3 w-3" /> : i === currentIdx ? <Truck className="h-3 w-3" /> : null}
              {s}
            </div>
            {i < STATUS_FLOW.length - 1 && <div className="h-px w-4 bg-border" />}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Deal Summary</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Quantity</span><span className="font-medium">{deal.quantityKg?.toLocaleString()} kg</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Agreed Price</span><span className="font-medium">{deal.currency} {deal.agreedPricePerKg?.toLocaleString()}/kg</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Total Value</span><span className="font-bold">{deal.currency} {deal.totalValue?.toLocaleString()}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Commission</span><span className="font-medium">{deal.currency} {deal.commissionAmount?.toLocaleString()}</span></div>
            <Separator />
            <div className="flex justify-between"><span className="text-muted-foreground">You are</span><span className="font-medium">{isBuyer ? "Buyer" : isSeller ? "Seller" : "Admin"}</span></div>
            {deal.deliveryTerms && <div className="flex justify-between"><span className="text-muted-foreground">Delivery Terms</span><span className="font-medium">{deal.deliveryTerms}</span></div>}
            {deal.grade && <div className="flex justify-between"><span className="text-muted-foreground">Grade</span><span className="font-medium">{deal.grade}</span></div>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Actions</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {deal.status === "NEGOTIATING" && (
              <Button className="w-full" onClick={() => transition.mutate("CONTRACT_SENT")}>
                <Send className="h-4 w-4 mr-2" /> Send Contract
              </Button>
            )}
            {deal.status === "CONTRACT_SENT" && (
              <Button className="w-full" onClick={() => signDeal.mutate()}>
                <FileText className="h-4 w-4 mr-2" /> Sign Contract
              </Button>
            )}
            {deal.status === "SIGNED" && isBuyer && (
              <Button className="w-full" onClick={() => transition.mutate("DEPOSIT_PAID")}>
                Mark Deposit Paid
              </Button>
            )}
            {deal.status === "DEPOSIT_PAID" && isSeller && (
              <Button className="w-full" onClick={() => transition.mutate("IN_TRANSIT")}>
                <Truck className="h-4 w-4 mr-2" /> Mark In Transit
              </Button>
            )}
            {deal.status === "IN_TRANSIT" && isBuyer && (
              <Button className="w-full" onClick={() => transition.mutate("DELIVERED")}>
                <CheckCircle2 className="h-4 w-4 mr-2" /> Confirm Delivery
              </Button>
            )}
            {deal.status === "DELIVERED" && (
              <Button className="w-full" onClick={() => transition.mutate("COMPLETED")}>
                <CheckCircle2 className="h-4 w-4 mr-2" /> Complete Deal
              </Button>
            )}
            {["DEPOSIT_PAID", "IN_TRANSIT", "DELIVERED"].includes(deal.status) && (
              <Dialog open={disputeOpen} onOpenChange={setDisputeOpen}>
                <DialogTrigger asChild>
                  <Button variant="destructive" className="w-full">
                    <AlertTriangle className="h-4 w-4 mr-2" /> Raise Dispute
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Raise a Dispute</DialogTitle>
                    <DialogDescription>
                      Describe the issue. Our arbitration team will review and contact both parties. Funds are locked until resolution.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="py-2 space-y-2">
                    <Label htmlFor="dispute-reason">Reason for Dispute</Label>
                    <Textarea
                      id="dispute-reason"
                      className="min-h-[120px]"
                      placeholder="Describe the issue in detail (minimum 20 characters)..."
                      value={disputeReason}
                      onChange={(e) => setDisputeReason(e.target.value)}
                      data-testid="textarea-dispute-reason"
                    />
                    <p className="text-xs text-muted-foreground">{disputeReason.trim().length} / 20 minimum characters</p>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => { setDisputeOpen(false); setDisputeReason(""); }}>Cancel</Button>
                    <Button
                      variant="destructive"
                      onClick={() => disputeMutation.mutate()}
                      disabled={disputeMutation.isPending || disputeReason.trim().length < 20}
                    >
                      {disputeMutation.isPending ? "Submitting..." : "Submit Dispute"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
            {!["COMPLETED", "DISPUTED", "CANCELLED"].includes(deal.status) && (
              <Button variant="outline" className="w-full text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30" onClick={() => transition.mutate("CANCELLED")}>
                <XCircle className="h-4 w-4 mr-2" /> Cancel Deal
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {deal.milestones?.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Payment Milestones</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {deal.milestones.map((m: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{m.title || "Milestone " + (i + 1)}</p>
                    <p className="text-sm text-muted-foreground">{m.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{m.amount} {deal.currency}</p>
                    <Badge variant={m.status === "RELEASED" ? "default" : "outline"}>{m.status || "PENDING"}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {deal.events?.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Event Timeline</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {deal.events.map((ev: any) => (
                <div key={ev.id} className="flex items-start gap-3 pb-3 border-l-2 border-border pl-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">{ev.eventType}</Badge>
                      <span className="text-xs text-muted-foreground">{new Date(ev.createdAt).toLocaleString()}</span>
                    </div>
                    {ev.notes && <p className="text-sm mt-1">{ev.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
