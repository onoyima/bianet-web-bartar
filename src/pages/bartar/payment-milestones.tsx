import { useState } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { customFetch } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { DollarSign, Clock, CheckCircle2, ArrowUpRight, Wallet } from "lucide-react";

interface Milestone {
  id: string;
  milestone: string;
  description: string;
  amount: number;
  currency: string;
  dueDate: string;
  status: "PENDING" | "PAID" | "RELEASED";
  escrowId: string;
}

interface DealData {
  id: string;
  buyerId: string;
  sellerId: string;
  milestones: Milestone[];
  dealCurrency?: string;
}

const STATUS_BADGE: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  PENDING: "outline",
  PAID: "secondary",
  RELEASED: "default",
};

const TABS = ["All", "Pending", "Paid", "Released"] as const;

export default function PaymentMilestones() {
  const { dealId } = useParams<{ dealId: string }>();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("All");

  const { data: deal, isLoading } = useQuery({
    queryKey: ["deal-milestones", dealId],
    queryFn: async () => {
      const res = await customFetch<DealData>(`/api/v1/bartar/deals/${dealId}`);
      return res;
    },
    enabled: !!dealId,
  });

  const milestoneMutation = useMutation({
    mutationFn: async ({ milestoneIndex, action }: { milestoneIndex: number; action: "PAID" | "RELEASED" }) => {
      await customFetch(`/api/v1/bartar/deals/${dealId}/milestones`, {
        method: "POST",
        body: JSON.stringify({ milestoneIndex, action }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deal-milestones", dealId] });
    },
  });

  const milestones = deal?.milestones ?? [];
  const isBuyer = user?.id === deal?.buyerId;
  const isSeller = user?.id === deal?.sellerId;

  const filtered = activeTab === "All"
    ? milestones
    : milestones.filter((m) => m.status === activeTab.toUpperCase());

  const totalAmount = milestones.reduce((s, m) => s + m.amount, 0);
  const completedAmount = milestones.filter((m) => m.status !== "PENDING").reduce((s, m) => s + m.amount, 0);
  const progressPct = totalAmount > 0 ? Math.round((completedAmount / totalAmount) * 100) : 0;

  const handlePay = (ms: Milestone, index: number) => {
    milestoneMutation.mutate(
      { milestoneIndex: index, action: "PAID" },
      {
        onSuccess: () => toast({ title: "Payment recorded", description: `Milestone "${ms.milestone}" marked as paid.` }),
        onError: (err: any) => toast({ title: "Error", description: err?.data?.error ?? err.message, variant: "destructive" }),
      },
    );
  };

  const handleRelease = (ms: Milestone, index: number) => {
    milestoneMutation.mutate(
      { milestoneIndex: index, action: "RELEASED" },
      {
        onSuccess: () => toast({ title: "Funds released", description: `Funds released for "${ms.milestone}".` }),
        onError: (err: any) => toast({ title: "Error", description: err?.data?.error ?? err.message, variant: "destructive" }),
      },
    );
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="max-w-5xl mx-auto text-center py-20">
        <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-30" />
        <h2 className="text-xl font-semibold">Deal not found</h2>
        <p className="text-sm text-muted-foreground mt-1">The requested deal could not be loaded.</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">Payment Milestones</h1>
        <p className="text-muted-foreground mt-1">Track and manage escrow payment milestones for deal #{dealId.substring(0, 8)}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Overall Progress</CardTitle>
          <CardDescription>Payment completion for this deal</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-6 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Completed</span>
                <span className="font-semibold">{progressPct}%</span>
              </div>
              <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
            <div className="flex gap-6 text-sm">
              <div className="text-center">
                <p className="text-muted-foreground">Total</p>
                <p className="font-bold text-lg">{deal.dealCurrency || "NGN"} {totalAmount.toLocaleString()}</p>
              </div>
              <div className="text-center">
                <p className="text-muted-foreground">Completed</p>
                <p className="font-bold text-lg text-primary">{deal.dealCurrency || "NGN"} {completedAmount.toLocaleString()}</p>
              </div>
              <div className="text-center">
                <p className="text-muted-foreground">Pending</p>
                <p className="font-bold text-lg text-muted-foreground">{deal.dealCurrency || "NGN"} {(totalAmount - completedAmount).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-0">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              {TABS.map((tab) => (
                <TabsTrigger key={tab} value={tab}>{tab}</TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent className="pt-4">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Wallet className="h-8 w-8 mx-auto mb-3 opacity-20" />
              <p>No {activeTab.toLowerCase()} milestones found.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Milestone</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((ms, index) => (
                  <TableRow key={ms.id}>
                    <TableCell className="font-medium">{ms.milestone}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{ms.description}</TableCell>
                    <TableCell className="font-mono text-sm">{ms.currency} {Number(ms.amount).toLocaleString()}</TableCell>
                    <TableCell className="text-sm">{new Date(ms.dueDate).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE[ms.status] ?? "outline"}>
                        {ms.status === "PENDING" && <Clock className="h-3 w-3 mr-1 inline" />}
                        {ms.status === "PAID" && <CheckCircle2 className="h-3 w-3 mr-1 inline" />}
                        {ms.status === "RELEASED" && <ArrowUpRight className="h-3 w-3 mr-1 inline" />}
                        {ms.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {ms.status === "PENDING" && isBuyer && (
                        <Button size="sm" onClick={() => handlePay(ms, milestones.indexOf(ms))} disabled={milestoneMutation.isPending}>
                          <DollarSign className="h-4 w-4 mr-1" />
                          Pay
                        </Button>
                      )}
                      {ms.status === "PAID" && isSeller && (
                        <Button size="sm" variant="secondary" onClick={() => handleRelease(ms, milestones.indexOf(ms))} disabled={milestoneMutation.isPending}>
                          <ArrowUpRight className="h-4 w-4 mr-1" />
                          Release
                        </Button>
                      )}
                      {ms.status === "RELEASED" && (
                        <span className="text-xs text-muted-foreground">Completed</span>
                      )}
                      {ms.status === "PENDING" && !isBuyer && <span className="text-xs text-muted-foreground">Awaiting buyer</span>}
                      {ms.status === "PAID" && !isSeller && <span className="text-xs text-muted-foreground">Awaiting seller release</span>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
