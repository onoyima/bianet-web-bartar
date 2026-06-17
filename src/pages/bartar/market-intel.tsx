import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { customFetch } from "@workspace/api-client-react";
import { TrendingUp, Search } from "lucide-react";

export default function MarketIntelPage() {
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["price-feed", search],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: "100" });
      if (search) params.set("commodity", search);
      const res = await customFetch<any>("/api/v1/bartar/price-feed?" + params);
      return res;
    },
  });

  const latestPrices = data?.length
    ? (() => {
        const grouped: Record<string, any> = {};
        for (const p of data) {
          if (!grouped[p.commodityName] || new Date(p.recordedAt) > new Date(grouped[p.commodityName].recordedAt)) {
            grouped[p.commodityName] = p;
          }
        }
        return Object.values(grouped).sort((a: any, b: any) => a.commodityName.localeCompare(b.commodityName));
      })()
    : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Market Intelligence</h1>
          <p className="text-muted-foreground mt-1">Real-time commodity price data across Nigeria.</p>
        </div>
      </div>

      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search commodity prices..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : latestPrices.length > 0 ? (
        <div>
          <h2 className="text-lg font-semibold mb-4">Latest Prices by Commodity</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {latestPrices.map((p: any) => (
              <Card key={p.id} className="hover:border-secondary transition-colors">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-display uppercase">{p.commodityName}</CardTitle>
                    <TrendingUp className="h-4 w-4 text-green-500" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground">
                    {p.currency} {p.pricePerKg?.toLocaleString()}
                    <span className="text-sm font-normal text-muted-foreground"> /kg</span>
                  </div>
                  <div className="flex justify-between mt-2 text-sm text-muted-foreground">
                    {p.state && <span>{p.state}</span>}
                    {p.grade && <Badge variant="outline" className="text-xs">{p.grade}</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Recorded: {new Date(p.recordedAt).toLocaleDateString()}
                    {p.source && " | Source: " + p.source}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-16 border border-dashed rounded-lg bg-card">
          <p className="text-xl font-medium">No price data available</p>
          <p className="text-muted-foreground mt-2">Price data will appear once admins record market prices.</p>
        </div>
      )}
    </div>
  );
}
