import { useState } from "react";
import { useParams, Link } from "wouter";
import {
  useGetEscrow,
  useGetBartarListing,
  useConfirmBartarDelivery,
  useGenerateContract,
  useSignContract,
  getGetEscrowQueryKey,
  getGetBartarListingQueryKey,
} from "@workspace/api-client-react";
import type { TradeContract, BartarListing } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Alert, AlertDescription, AlertTitle,
} from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  PenLine,
  ExternalLink,
  CreditCard,
  Wallet,
  User,
  Building,
  ChevronRight,
  Scale,
  Banknote,
  Package,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { initializePayment } from "@/lib/bartar-api";
import { useMutation } from "@tanstack/react-query";

const ESCROW_STEPS = [
  { key: "pending", label: "Initiated", icon: FileText },
  { key: "funded", label: "Funded", icon: Wallet },
  { key: "released", label: "Completed", icon: CheckCircle2 },
];

const STATUS_BADGES: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending:  { label: "Pending",          variant: "outline"     },
  funded:   { label: "Funded",           variant: "secondary"   },
  released: { label: "Completed",        variant: "default"     },
  refunded: { label: "Refunded",         variant: "outline"     },
  disputed: { label: "Under Dispute",    variant: "destructive" },
  resolved: { label: "Resolved",         variant: "default"     },
};

function EscrowStatusTimeline({ status, contract }: { status: string; contract?: TradeContract | null }) {
  const steps = ESCROW_STEPS;
  const currentIdx = steps.findIndex((s) => s.key === status);
  const activeIdx = currentIdx >= 0 ? currentIdx : -1;
  const isTerminal = ["released", "refunded", "resolved"].includes(status);

  return (
    <div className="w-full">
      <div className="relative">
        {steps.map((step, idx) => {
          const StepIcon = step.icon;
          const isCompleted = idx < activeIdx;
          const isCurrent = idx === activeIdx && !isTerminal;
          const isActive = isCompleted || isCurrent;

          return (
            <div key={step.key} className="flex items-start gap-4 pb-8 last:pb-0 relative">
              {idx < steps.length - 1 && (
                <div
                  className={`absolute left-[19px] top-10 w-0.5 h-full -z-0 ${
                    idx < activeIdx ? "bg-primary" : "bg-muted"
                  }`}
                />
              )}
              <div
                className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${
                  isCompleted
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                    : isCurrent
                    ? "bg-primary/20 text-primary border-2 border-primary"
                    : "bg-muted text-muted-foreground"
                } ${isCurrent ? "animate-pulse" : ""}`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <StepIcon className="h-4 w-4" />
                )}
              </div>
              <div className="pt-1.5 flex-1 min-w-0">
                <p className={`text-sm font-medium ${isActive ? "text-foreground" : "text-muted-foreground"}`}>
                  {step.label}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isCompleted ? "Completed" : isCurrent ? "In progress" : "Pending"}
                </p>
              </div>
            </div>
          );
        })}

        {status === "disputed" && (
          <div className="pb-8 relative">
            <div className="absolute left-[19px] top-10 w-0.5 h-full bg-destructive -z-0" />
            <div className="flex items-start gap-4">
              <div className="relative z-10 w-10 h-10 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shrink-0 shadow-md shadow-destructive/30">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="pt-1.5">
                <p className="text-sm font-medium text-destructive">Dispute Raised</p>
                <p className="text-xs text-muted-foreground mt-0.5">Awaiting resolution</p>
              </div>
            </div>
          </div>
        )}

        {(status === "resolved" || status === "refunded") && (
          <div className="flex items-start gap-4">
            <div className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 shadow-md ${
              status === "resolved"
                ? "bg-primary text-primary-foreground shadow-primary/30"
                : "bg-muted text-muted-foreground"
            }`}>
              <Scale className="h-5 w-5" />
            </div>
            <div className="pt-1.5">
              <p className="text-sm font-medium">{status === "resolved" ? "Resolved" : "Refunded"}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {status === "resolved" ? "Dispute resolved" : "Funds returned to buyer"}
              </p>
            </div>
          </div>
        )}
      </div>

      {contract && contract.signedByBuyer && contract.signedBySeller && (
        <div className="mt-4 pt-4 border-t border-border">
          <div className="flex items-center gap-2 text-xs text-primary">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Contract fully executed by both parties</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BartarEscrowDetail() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: escrow, isLoading } = useGetEscrow(id!, {
    query: { enabled: !!id, queryKey: getGetEscrowQueryKey(id!) },
  });

  const listingId = escrow?.listingId;
  const { data: listing } = useGetBartarListing(listingId ?? "", {
    query: { enabled: !!listingId, queryKey: getGetBartarListingQueryKey(listingId ?? "") },
  });

  const confirmMutation = useConfirmBartarDelivery();
  const generateContractMutation = useGenerateContract();
  const signContractMutation = useSignContract();

  const payMutation = useMutation({
    mutationFn: () => initializePayment(id!),
    onSuccess: (res) => {
      window.location.href = res.authorizationUrl;
    },
    onError: (err: any) => {
      toast({ title: "Payment initiation failed", description: err?.data?.error ?? err.message, variant: "destructive" });
    },
  });

  const [contract, setContract] = useState<TradeContract | null>(null);
  const [confirmPin, setConfirmPin] = useState("");
  const [confirmCode, setConfirmCode] = useState("");
  const [signPin, setSignPin] = useState("");
  const [contractTerms, setContractTerms] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signOpen, setSignOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);

  const handleGenerateContract = async () => {
    if (contractTerms.trim().length < 50) return;
    try {
      const result = await generateContractMutation.mutateAsync({
        data: { escrowId: id!, terms: contractTerms.trim() },
      });
      setContract(result);
      toast({ title: "Contract generated", description: "Review the terms and sign to proceed." });
    } catch (err: any) {
      toast({ title: "Generation failed", description: err?.data?.error ?? err.message, variant: "destructive" });
    }
  };

  const handleSign = async () => {
    if (!contract) return;
    if (!signPin || signPin.length < 4) {
      toast({ title: "PIN required", description: "Enter your transaction PIN to sign.", variant: "destructive" });
      return;
    }
    try {
      const updated = await signContractMutation.mutateAsync({
        id: contract.id,
        data: { pin: signPin },
      });
      setContract(updated);
      setSignOpen(false);
      toast({ title: "Contract signed", description: "Your signature has been recorded on-chain." });
      queryClient.invalidateQueries({ queryKey: getGetEscrowQueryKey(id!) });
    } catch (err: any) {
      toast({ title: "Signing failed", description: err?.data?.error ?? err.message, variant: "destructive" });
    }
  };

  const handleConfirmDelivery = async () => {
    if (!confirmPin || confirmPin.length < 4) {
      toast({ title: "PIN required", description: "Enter your 4–6 digit transaction PIN.", variant: "destructive" });
      return;
    }
    if (!confirmCode) {
      toast({ title: "Verification code required", description: "Enter the shipment verification code.", variant: "destructive" });
      return;
    }
    try {
      await confirmMutation.mutateAsync({
        id: id!,
        data: { pin: confirmPin, verificationCode: confirmCode },
      });
      toast({ title: "Delivery confirmed", description: "Escrow funds have been released to the seller." });
      setConfirmOpen(false);
      queryClient.invalidateQueries({ queryKey: getGetEscrowQueryKey(id!) });
    } catch (err: any) {
      toast({ title: "Confirmation failed", description: err?.data?.error ?? err.message, variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-56 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (!escrow) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
        <h2 className="text-xl font-semibold">Escrow not found</h2>
        <p className="text-muted-foreground mt-2 text-sm">This trade may have been archived or you don't have access.</p>
        <Link href="/bartar" className="text-primary hover:underline mt-6 inline-block text-sm">Back to Exchange</Link>
      </div>
    );
  }

  const statusCfg = STATUS_BADGES[escrow.status] ?? { label: escrow.status, variant: "outline" as const };
  const canPay = escrow.status === "pending" && escrow.platform === "bartar";
  const canConfirm = escrow.status === "funded";
  const canGenerate = escrow.status === "funded" && !contract;
  const canSign = !!contract && (!contract.signedByBuyer || !contract.signedBySeller);
  const bothSigned = contract?.signedByBuyer && contract?.signedBySeller;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back link */}
      <Link
        href="/bartar"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors"
        data-testid="link-back-bartar"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Exchange
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-display font-bold" data-testid="text-escrow-id">
              Trade #{escrow.id.substring(0, 8).toUpperCase()}
            </h1>
            <Badge variant={statusCfg.variant} className="text-sm px-3 py-1.5" data-testid="status-escrow">
              {statusCfg.label}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-1">Bartar commodity escrow</p>
        </div>
      </div>

      {/* Status Timeline */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Trade Progress
          </CardTitle>
          <CardDescription>Timeline of this commodity trade</CardDescription>
        </CardHeader>
        <CardContent>
          <EscrowStatusTimeline status={escrow.status} contract={contract} />
        </CardContent>
      </Card>

      {/* Alerts */}
      {escrow.status === "disputed" && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Dispute in progress</AlertTitle>
          <AlertDescription>Arbitration is underway. All funds remain locked until resolution.</AlertDescription>
        </Alert>
      )}

      {escrow.status === "released" && (
        <Alert>
          <CheckCircle2 className="h-4 w-4" />
          <AlertTitle>Trade complete</AlertTitle>
          <AlertDescription>Delivery was confirmed and funds were released to the seller.</AlertDescription>
        </Alert>
      )}

      {/* Financial + Parties Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Financial Settlement */}
        <Card className="lg:col-span-2" data-testid="card-escrow-financials">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-primary" />
              Financial Settlement
            </CardTitle>
            <CardDescription>All amounts are held in escrow until delivery is confirmed</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 text-sm">
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground text-xs">Contract Value</dt>
                <dd className="font-bold text-3xl mt-1 text-foreground">
                  {escrow.currency ?? "NGN"} {Number(escrow.amount).toLocaleString()}
                </dd>
              </div>
              <Separator className="sm:col-span-2" />
              {escrow.platformCommission && (
                <div>
                  <dt className="text-muted-foreground">Platform Fee</dt>
                  <dd className="font-medium mt-1">{escrow.currency ?? "NGN"} {Number(escrow.platformCommission).toLocaleString()}</dd>
                </div>
              )}
              {escrow.logisticsFee && (
                <div>
                  <dt className="text-muted-foreground">Logistics</dt>
                  <dd className="font-medium mt-1">{escrow.currency ?? "NGN"} {Number(escrow.logisticsFee).toLocaleString()}</dd>
                </div>
              )}
              {escrow.netSellerPayout && (
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Net Seller Payout</dt>
                  <dd className="font-semibold text-lg mt-1 text-primary">{escrow.currency ?? "NGN"} {Number(escrow.netSellerPayout).toLocaleString()}</dd>
                </div>
              )}
              <Separator className="sm:col-span-2" />
              <div>
                <dt className="text-muted-foreground flex items-center gap-1">
                  <User className="h-3 w-3" /> Buyer
                </dt>
                <dd className="font-medium mt-1 font-mono text-xs">{escrow.buyerId}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground flex items-center gap-1">
                  <Building className="h-3 w-3" /> Seller
                </dt>
                <dd className="font-medium mt-1 font-mono text-xs">{escrow.sellerId}</dd>
              </div>
              {escrow.depositedAt && (
                <div>
                  <dt className="text-muted-foreground">Funded At</dt>
                  <dd className="font-medium mt-1">{new Date(escrow.depositedAt).toLocaleString()}</dd>
                </div>
              )}
              {escrow.paymentReference && (
                <div>
                  <dt className="text-muted-foreground">Payment Ref</dt>
                  <dd className="font-mono text-xs mt-1 break-all">{escrow.paymentReference}</dd>
                </div>
              )}
            </dl>
          </CardContent>
        </Card>

        {/* Sidebar - Quick Actions */}
        <div className="space-y-4">
          {/* Payment / Confirm CTAs */}
          {canPay && (
            <Button
              className="w-full h-12 text-base"
              onClick={() => payMutation.mutate()}
              disabled={payMutation.isPending}
              data-testid="button-deposit-payment"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              {payMutation.isPending ? "Processing..." : `Deposit ${escrow.currency ?? "NGN"} ${Number(escrow.amount).toLocaleString()}`}
            </Button>
          )}

          {canConfirm && (
            <div className="space-y-3">
              <div className="flex items-start gap-3 bg-secondary/10 border border-secondary/20 rounded-lg p-4">
                <ShieldCheck className="h-5 w-5 text-secondary shrink-0 mt-0.5" />
                <p className="text-sm text-secondary-foreground">
                  Only confirm delivery after physically inspecting the shipment. This releases escrow funds to the seller permanently.
                </p>
              </div>
              <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full h-12 text-base" data-testid="button-confirm-delivery">
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Confirm Shipment Received
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Confirm Receipt of Shipment</DialogTitle>
                    <DialogDescription>
                      This will release funds to the seller. Only confirm after full inspection of the received commodity.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-2">
                    <div className="space-y-2">
                      <Label htmlFor="confirm-bartar-code">Shipment Verification Code</Label>
                      <Input
                        id="confirm-bartar-code"
                        placeholder="Code provided by seller/logistics"
                        value={confirmCode}
                        onChange={(e) => setConfirmCode(e.target.value)}
                        data-testid="input-confirm-code"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirm-bartar-pin">Transaction PIN</Label>
                      <Input
                        id="confirm-bartar-pin"
                        type="password"
                        maxLength={6}
                        placeholder="4–6 digit PIN"
                        value={confirmPin}
                        onChange={(e) => setConfirmPin(e.target.value)}
                        data-testid="input-confirm-pin"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancel</Button>
                    <Button onClick={handleConfirmDelivery} disabled={confirmMutation.isPending} data-testid="button-confirm-submit">
                      {confirmMutation.isPending ? "Processing..." : "Release Funds"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          )}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Trade Contract
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {!contract ? (
                <>
                  <p className="text-xs text-muted-foreground">No contract generated yet.</p>
                  {canGenerate && (
                    <Dialog open={generateOpen} onOpenChange={setGenerateOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" className="w-full" size="sm" data-testid="button-generate-contract">
                          <FileText className="h-4 w-4 mr-2" />
                          Generate Contract
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Generate Trade Contract</DialogTitle>
                          <DialogDescription>
                            Define the binding terms of this commodity trade. Both parties must sign before delivery can be confirmed.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="py-2 space-y-2">
                          <Label htmlFor="contract-terms">Contract Terms</Label>
                          <Textarea
                            id="contract-terms"
                            className="min-h-[140px]"
                            placeholder="Describe commodity grade, quantity, delivery conditions, inspection requirements, and any other binding terms... (min 50 characters)"
                            value={contractTerms}
                            onChange={(e) => setContractTerms(e.target.value)}
                            data-testid="textarea-contract-terms"
                          />
                          <p className="text-xs text-muted-foreground">{contractTerms.trim().length} / 50 minimum characters</p>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setGenerateOpen(false)}>Cancel</Button>
                          <Button
                            onClick={async () => { await handleGenerateContract(); setGenerateOpen(false); }}
                            disabled={generateContractMutation.isPending || contractTerms.trim().length < 50}
                            data-testid="button-generate-submit"
                          >
                            {generateContractMutation.isPending ? "Generating..." : "Generate Contract"}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5">
                      {contract.signedByBuyer
                        ? <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                        : <Clock className="h-3.5 w-3.5 text-muted-foreground" />}
                      Buyer {contract.signedByBuyer ? "signed" : "pending"}
                    </span>
                    <span className="flex items-center gap-1.5">
                      {contract.signedBySeller
                        ? <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                        : <Clock className="h-3.5 w-3.5 text-muted-foreground" />}
                      Seller {contract.signedBySeller ? "signed" : "pending"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 p-2.5 bg-muted/40 rounded-lg border border-border">
                    <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-[11px] font-mono text-muted-foreground truncate">SHA-256: {contract.contentHash.substring(0, 20)}...</span>
                    {contract.contentUrl && (
                      <a href={contract.contentUrl} target="_blank" rel="noreferrer" className="text-primary hover:text-primary/80 shrink-0" data-testid="link-contract-doc">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  {bothSigned && (
                    <Alert className="py-2">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <AlertTitle className="text-xs">Fully executed</AlertTitle>
                    </Alert>
                  )}

                  {canSign && (
                    <Dialog open={signOpen} onOpenChange={setSignOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" className="w-full" size="sm" data-testid="button-sign-contract">
                          <PenLine className="h-4 w-4 mr-2" />
                          Sign Contract
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Sign Trade Contract</DialogTitle>
                          <DialogDescription>
                            By signing, you agree to the terms of this commodity trade. Your signature is legally binding and timestamped.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="py-3 space-y-2">
                          <Label htmlFor="sign-pin">Transaction PIN</Label>
                          <Input
                            id="sign-pin"
                            type="password"
                            maxLength={6}
                            placeholder="4–6 digit PIN"
                            value={signPin}
                            onChange={(e) => setSignPin(e.target.value)}
                            data-testid="input-sign-pin"
                          />
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setSignOpen(false)}>Cancel</Button>
                          <Button onClick={handleSign} disabled={signContractMutation.isPending} data-testid="button-sign-submit">
                            {signContractMutation.isPending ? "Signing..." : "Sign Contract"}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {listing && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary" />
                  Listing Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Title</p>
                  <p className="font-medium">{listing.commodity || "—"}</p>
                </div>
                {(listing as any).quantity && (
                  <div>
                    <p className="text-xs text-muted-foreground">Quantity</p>
                    <p className="font-medium">{(listing as any).quantity} {(listing as any).unit || ""}</p>
                  </div>
                )}
                {(listing as any).price && (
                  <div>
                    <p className="text-xs text-muted-foreground">Price</p>
                    <p className="font-medium">{(listing as any).currency || "NGN"} {Number((listing as any).price).toLocaleString()}</p>
                  </div>
                )}
                {escrow.paymentReference && (
                  <>
                    <Separator />
                    <div>
                      <p className="text-xs text-muted-foreground">Payment Ref</p>
                      <p className="font-mono text-[10px] break-all">{escrow.paymentReference}</p>
                    </div>
                  </>
                )}
                {escrow.depositedAt && (
                  <div>
                    <p className="text-xs text-muted-foreground">Funded At</p>
                    <p className="font-medium">{new Date(escrow.depositedAt).toLocaleString()}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
