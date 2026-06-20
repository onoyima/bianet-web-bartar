import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShoppingCart, Trash2, ArrowLeft, Loader2 } from "lucide-react";

interface CartItem {
  id: string;
  listingId: string;
  quantity: number;
  title?: string;
  price?: number;
  currency?: string;
  unit?: string;
  imageUrl?: string;
}

export default function CartPage() {
  const [, setLocation] = useLocation();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCart = useCallback(async () => {
    try {
      const token = sessionStorage.getItem("accessToken");
      const res = await fetch("/api/v1/cart", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Failed to fetch cart");
      const json = await res.json();
      setItems(json.data ?? []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCart(); }, [fetchCart]);

  const removeItem = async (itemId: string) => {
    try {
      const token = sessionStorage.getItem("accessToken");
      await fetch(`/api/v1/cart/${itemId}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setItems(prev => prev.filter(i => i.id !== itemId));
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" onClick={() => setLocation("/bartar")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Continue Browsing
        </Button>
        <h1 className="text-2xl font-bold">Cart</h1>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-16">
          <ShoppingCart className="h-16 w-16 mx-auto mb-4 text-muted-foreground/30" />
          <h2 className="text-xl font-semibold mb-2">Your cart is empty</h2>
          <p className="text-muted-foreground mb-4">Browse bartar listings and add items to your cart.</p>
          <Button onClick={() => setLocation("/bartar")}>Browse Listings</Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex-1">
                  <p className="font-medium">{item.title ?? "Listing"}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.currency ?? "NGN"} {item.price?.toLocaleString() ?? "—"} / {item.unit ?? "unit"}
                  </p>
                  <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => removeItem(item.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
