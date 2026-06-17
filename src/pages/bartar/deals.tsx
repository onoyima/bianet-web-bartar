import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { customFetch } from "@workspace/api-client-react";
import { Handshake } from "lucide-react";

const DEAL_STATUS_COLORS: Record<string, string> = {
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

export default function DealsPage() {
  const [statusFilter, setStatusFilter] = useState<string>("");

  const { data, isLoading } = useQuery({
    queryKey: ["deals", statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      const res = await customFetch<any>(`/api/v1/bartar/deals?${params}`);
      return res;
    },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Deal Pipeline</h1>
          <p className="text-muted-foreground mt-1">Track your active trades from negotiation to completion.</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {["", "NEGOTIATING", "SIGNED", "DEPOSIT_PAID", "IN_TRANSIT", "COMPLETED", "DISPUTED"].map((s) => (
          <Button
            key={s}
            variant={statusFilter === s ? "default" : "outline"}
            size="sm"
            onClick={() => setStatusFilter(s)}
          >
            {s || "All"}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : data?.data?.length > 0 ? (
        <div className="space-y-4">
          {data.data.map((deal: any) => (
            <Link key={deal.id} href={`/bartar/deals/${deal.id}`}>
              <Card className="cursor-pointer hover:border-secondary transition-colors">
                <CardContent className="p-6">
                  <div className="flex items-start md:items-center justify-between gap-4 flex-col md:flex-row">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <Handshake className="h-5 w-5 text-muted-foreground" />
                        <h3 className="font-semibold text-lg">{deal.commodityName}</h3>
                        <Badge className={DEAL_STATUS_COLORS[deal.status]}>{deal.status}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        <span>{deal.quantityKg?.toLocaleString()} kg</span>
                        <span>{deal.currency} {deal.agreedPricePerKg?.toLocaleString()}/kg</span>
                        <span>Total: {deal.currency} {deal.totalValue?.toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(deal.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 border border-dashed rounded-lg bg-card">
          <p className="text-xl font-medium">No deals yet</p>
          <p className="text-muted-foreground mt-2">Deals are created from matched RFQs.</p>
        </div>
      )}
    </div>
  );
}
