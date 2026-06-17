import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { customFetch, useSignContract, getGetEscrowQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ArrowLeft, CheckCircle2, Clock, FileDown, PenLine, ShieldCheck } from "lucide-react";

export default function ContractView() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [signOpen, setSignOpen] = useState(false);
  const [signPin, setSignPin] = useState("");

  const { data: contract, isLoading } = useQuery({
    queryKey: ["bartar-contract", id],
    queryFn: () => customFetch<any>(`/api/v1/bartar/contracts/${id}`),
    enabled: !!id,
  });

  const signMutation = useSignContract();

  const handleSign = async () => {
    if (!signPin || signPin.length < 4) {
      toast({ title: "PIN required", description: "Enter your 4–6 digit transaction PIN.", variant: "destructive" });
      return;
    }
    try {
      await signMutation.mutateAsync({ id: id!, data: { pin: signPin } });
      toast({ title: "Contract signed", description: "Your digital signature has been recorded." });
      setSignOpen(false);
      queryClient.invalidateQueries({ queryKey: ["bartar-contract", id] });
    } catch (err: any) {
      toast({ title: "Signing failed", description: err?.data?.error ?? err.message, variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="max-w-4xl mx-auto text-center py-20">
        <h2 className="text-xl font-semibold">Contract not found</h2>
        <Link href="/bartar" className="text-primary hover:underline mt-4 inline-block text-sm">Back to Exchange</Link>
      </div>
    );
  }

  const isBuyer = user?.sub === contract.escrow?.buyerId;
  const isSeller = user?.sub === contract.escrow?.sellerId;
  const hasSigned = isBuyer ? contract.signedByBuyer : isSeller ? contract.signedBySeller : false;
  const bothSigned = contract.signedByBuyer && contract.signedBySeller;
  const currentUserRole = isBuyer ? "Buyer" : isSeller ? "Seller" : "Observer";

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link href="/bartar" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Exchange
      </Link>

      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-display font-bold">Trade Contract</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Ref: {contract.id?.substring(0, 8).toUpperCase()} · Escrow: {contract.escrowId?.substring(0, 8).toUpperCase()}
          </p>
        </div>
        <Badge variant={bothSigned ? "default" : "outline"} className="text-sm px-3 py-1.5">
          {bothSigned ? "Fully Executed" : hasSigned ? "Partially Signed" : "Pending Signatures"}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Parties</CardTitle>
          <CardDescription>Buyer and seller identified in this contract</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
            <div>
              <dt className="text-muted-foreground">Buyer</dt>
              <dd className="font-medium mt-1">{contract.buyer?.businessName ?? `${contract.buyer?.firstName ?? ""} ${contract.buyer?.lastName ?? ""}`}</dd>
              <dd className="font-mono text-xs text-muted-foreground">{contract.escrow?.buyerId}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Seller</dt>
              <dd className="font-medium mt-1">{contract.seller?.businessName ?? `${contract.seller?.firstName ?? ""} ${contract.seller?.lastName ?? ""}`}</dd>
              <dd className="font-mono text-xs text-muted-foreground">{contract.escrow?.sellerId}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Contract Value</dt>
              <dd className="font-medium mt-1">{contract.escrow?.currency ?? "NGN"} {Number(contract.escrow?.amount ?? 0).toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Created</dt>
              <dd className="font-medium mt-1">{new Date(contract.createdAt).toLocaleDateString()}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contract Terms</CardTitle>
          <CardDescription>Binding terms of this commodity trade</CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="whitespace-pre-wrap text-sm text-foreground bg-muted/30 p-4 rounded-lg border border-border font-sans leading-relaxed">{contract.terms}</pre>
          {contract.contentHash && (
            <div className="flex items-center gap-2 mt-3 p-2 bg-muted/40 rounded text-xs text-muted-foreground">
              <ShieldCheck className="h-3 w-3" />
              <span className="font-mono">SHA-256: {contract.contentHash.substring(0, 20)}...</span>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Signatures</CardTitle>
          <CardDescription>Digital signatures and execution status</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className={`p-4 rounded-lg border ${contract.signedByBuyer ? "border-primary/30 bg-primary/5" : "border-border bg-muted/20"}`}>
              <div className="flex items-center gap-2">
                {contract.signedByBuyer ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <Clock className="h-5 w-5 text-muted-foreground" />}
                <span className="font-medium text-sm">Buyer Signature</span>
              </div>
              {contract.signedByBuyer ? (
                <p className="text-xs text-muted-foreground mt-2">
                  Signed by {contract.buyer?.businessName ?? `${contract.buyer?.firstName ?? ""} ${contract.buyer?.lastName ?? ""}`}
                  <br />{contract.buyerSignedAt ? new Date(contract.buyerSignedAt).toLocaleString() : ""}
                </p>
              ) : <p className="text-xs text-muted-foreground mt-2">Awaiting buyer signature</p>}
            </div>
            <div className={`p-4 rounded-lg border ${contract.signedBySeller ? "border-primary/30 bg-primary/5" : "border-border bg-muted/20"}`}>
              <div className="flex items-center gap-2">
                {contract.signedBySeller ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <Clock className="h-5 w-5 text-muted-foreground" />}
                <span className="font-medium text-sm">Seller Signature</span>
              </div>
              {contract.signedBySeller ? (
                <p className="text-xs text-muted-foreground mt-2">
                  Signed by {contract.seller?.businessName ?? `${contract.seller?.firstName ?? ""} ${contract.seller?.lastName ?? ""}`}
                  <br />{contract.sellerSignedAt ? new Date(contract.sellerSignedAt).toLocaleString() : ""}
                </p>
              ) : <p className="text-xs text-muted-foreground mt-2">Awaiting seller signature</p>}
            </div>
          </div>

          {!hasSigned && !bothSigned && user?.sub && (
            <Dialog open={signOpen} onOpenChange={setSignOpen}>
              <DialogTrigger asChild>
                <div className="flex items-center gap-3 p-3 bg-secondary/10 rounded-lg border border-secondary/20 cursor-pointer hover:bg-secondary/20 transition-colors" onClick={() => {}}>
                  <PenLine className="h-5 w-5 text-secondary shrink-0" />
                  <p className="text-sm text-secondary-foreground flex-1">Sign as {currentUserRole} to execute this contract.</p>
                  <Button size="sm">Sign Contract</Button>
                </div>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Sign Trade Contract</DialogTitle>
                  <DialogDescription>Enter your transaction PIN to digitally sign this contract.</DialogDescription>
                </DialogHeader>
                <div className="py-3 space-y-2">
                  <Label htmlFor="sign-pin">Transaction PIN</Label>
                  <Input id="sign-pin" type="password" maxLength={6} placeholder="4–6 digit PIN" value={signPin} onChange={(e) => setSignPin(e.target.value)} />
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setSignOpen(false)}>Cancel</Button>
                  <Button onClick={handleSign} disabled={signMutation.isPending}>
                    {signMutation.isPending ? "Signing..." : "Sign Contract"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}

          {hasSigned && !bothSigned && (
            <div className="flex items-center gap-2 p-3 bg-primary/5 rounded-lg border border-primary/20">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
              <p className="text-sm text-foreground">You have signed this contract as {currentUserRole}. Waiting for the other party.</p>
            </div>
          )}

          {bothSigned && (
            <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
              <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
              <p className="text-sm text-green-700 dark:text-green-400">Contract fully executed by both parties.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {contract.contentUrl && (
        <div className="flex justify-end">
          <Button variant="outline" asChild>
            <a href={contract.contentUrl} target="_blank" rel="noreferrer">
              <FileDown className="h-4 w-4 mr-2" />
              View Full Contract
            </a>
          </Button>
        </div>
      )}
    </div>
  );
}
