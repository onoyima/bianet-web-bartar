import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { customFetch } from "@workspace/api-client-react";
import { ArrowLeft } from "lucide-react";

export default function NewRfqPage() {
  const [, setLocation] = useLocation();
  const [form, setForm] = useState({
    commodityName: "",
    commodityTypeId: "",
    gradePreference: "",
    quantityKg: "",
    priceCeiling: "",
    currency: "NGN",
    requiredBy: "",
    deliveryState: "",
    deliveryAddress: "",
    additionalSpecs: "",
    expiresAt: "",
  });

  const { data: commodityTypes } = useQuery({
    queryKey: ["commodity-types"],
    queryFn: async () => {
      const res = await customFetch<any>("/api/v1/bartar/commodity-types");
      return res;
    },
  });

  const createRfq = useMutation({
    mutationFn: async (body: any) => {
      const res = await customFetch<any>("/api/v1/bartar/rfq", { method: "POST", body: JSON.stringify(body) });
      if (!res.ok) throw new Error(await res.text());
      return res;
    },
    onSuccess: () => {
      toast.success("RFQ created successfully");
      setLocation("/bartar/rfq");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createRfq.mutate({
      ...form,
      quantityKg: parseFloat(form.quantityKg),
      priceCeiling: parseInt(form.priceCeiling),
      additionalSpecs: form.additionalSpecs ? JSON.parse(form.additionalSpecs) : undefined,
      requiredBy: form.requiredBy || undefined,
      expiresAt: form.expiresAt || undefined,
    });
  };

  const update = (field: string) => (e: any) =>
    setForm((prev) => ({ ...prev, [field]: e.target?.value ?? e }));

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/bartar/rfq")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-display font-bold">New Request for Quote</h1>
          <p className="text-muted-foreground">Describe what you need — suppliers will respond with offers.</p>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>Commodity Details</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Commodity Name *</Label>
                <Input value={form.commodityName} onChange={update("commodityName")} placeholder="e.g. Sesame Seeds" required />
              </div>
              <div className="space-y-2">
                <Label>Commodity Type</Label>
                <Select value={form.commodityTypeId} onValueChange={update("commodityTypeId")}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    {commodityTypes?.map((ct: any) => (
                      <SelectItem key={ct.id} value={ct.id}>{ct.name} ({ct.category})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Grade Preference</Label>
                <Input value={form.gradePreference} onChange={update("gradePreference")} placeholder="e.g. Grade A" />
              </div>
              <div className="space-y-2">
                <Label>Quantity (kg) *</Label>
                <Input type="number" value={form.quantityKg} onChange={update("quantityKg")} placeholder="1000" required />
              </div>
              <div className="space-y-2">
                <Label>Price Ceiling (per kg) *</Label>
                <Input type="number" value={form.priceCeiling} onChange={update("priceCeiling")} placeholder="1500" required />
              </div>
              <div className="space-y-2">
                <Label>Currency</Label>
                <Select value={form.currency} onValueChange={update("currency")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NGN">NGN</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Required By</Label>
                <Input type="date" value={form.requiredBy} onChange={update("requiredBy")} />
              </div>
              <div className="space-y-2">
                <Label>Delivery State</Label>
                <Input value={form.deliveryState} onChange={update("deliveryState")} placeholder="e.g. Lagos" />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Delivery Address</Label>
              <Textarea value={form.deliveryAddress} onChange={update("deliveryAddress")} />
            </div>

            <div className="space-y-2">
              <Label>Additional Specs (JSON)</Label>
              <Textarea value={form.additionalSpecs} onChange={update("additionalSpecs")} placeholder='{"moisture": "8%", "packaging": "50kg bags"}' />
            </div>

            <div className="space-y-2">
              <Label>RFQ Expires At</Label>
              <Input type="date" value={form.expiresAt} onChange={update("expiresAt")} />
            </div>

            <Button type="submit" className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90" disabled={createRfq.isPending}>
              {createRfq.isPending ? "Submitting..." : "Post RFQ"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
