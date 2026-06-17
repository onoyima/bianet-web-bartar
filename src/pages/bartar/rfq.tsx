import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Search, FileText } from "lucide-react";
import { Link } from "wouter";
import { customFetch } from "@workspace/api-client-react";

export default function RfqPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");

  const { data, isLoading } = useQuery({
    queryKey: ["rfqs", statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      const res = await customFetch<any>(`/api/v1/bartar/rfq?${params}`);
      return res;
    },
  });

  const statusColors: Record<string, string> = {
    OPEN: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    MATCHING: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    NEGOTIATING: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    CLOSED_DEAL: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
    EXPIRED: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
    CANCELLED: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Requests for Quote</h1>
          <p className="text-muted-foreground mt-1">Post what you need and let suppliers compete for your business.</p>
        </div>
        <Link href="/bartar/rfq/new">
          <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
            <Plus className="h-4 w-4 mr-2" />
            New RFQ
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search RFQs..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {["", "OPEN", "MATCHING", "NEGOTIATING", "CLOSED_DEAL", "CANCELLED"].map((s) => (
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
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader><Skeleton className="h-6 w-1/3" /></CardHeader>
              <CardContent><Skeleton className="h-4 w-2/3" /></CardContent>
            </Card>
          ))}
        </div>
      ) : data?.data?.length > 0 ? (
        <div className="space-y-4">
          {data.data.filter((r: any) =>
            !search || r.commodityName.toLowerCase().includes(search.toLowerCase())
          ).map((rfq: any) => (
            <Link key={rfq.id} href={`/bartar/rfq/${rfq.id}`}>
              <Card className="cursor-pointer hover:border-secondary transition-colors">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <h3 className="font-semibold text-lg">{rfq.commodityName}</h3>
                        <Badge className={statusColors[rfq.status] || ""}>{rfq.status}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                        <span>Qty: {rfq.quantityKg?.toLocaleString()} kg</span>
                        <span>Price ceiling: {rfq.currency} {rfq.priceCeiling?.toLocaleString()}/kg</span>
                        {rfq.deliveryState && <span>Delivery: {rfq.deliveryState}</span>}
                        {rfq.requiredBy && <span>Required by: {new Date(rfq.requiredBy).toLocaleDateString()}</span>}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 border border-dashed rounded-lg bg-card">
          <p className="text-xl font-medium">No RFQs found</p>
          <p className="text-muted-foreground mt-2">Create your first RFQ to source commodities.</p>
        </div>
      )}
    </div>
  );
}
