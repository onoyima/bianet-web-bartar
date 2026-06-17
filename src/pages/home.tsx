import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { customFetch } from "@workspace/api-client-react";
import { Package } from "lucide-react";

interface ListingItem {
  id: string;
  commodity: string;
  price: number;
  currency: string;
  quantity: number;
  unit: string;
  originCountry: string;
  qualityGrade: string;
  imageUrls: string[];
}

interface ListingsResponse {
  data: ListingItem[];
  meta: { total: number };
}

export default function Home() {
  const [listings, setListings] = useState<ListingItem[]>([]);

  useEffect(() => {
    customFetch<ListingsResponse>("/api/v1/bartar/listings?limit=6")
      .then((data) => setListings(data.data ?? []))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <header className="px-6 lg:px-12 py-4 flex items-center justify-between border-b border-border bg-card">
        <img src="/bartar-logo.png" alt="Bartar" className="h-8" />
        <nav className="flex items-center gap-4">
          <Link href="/login" className="text-sm font-medium hover:text-primary transition-colors">Log In</Link>
          <Link href="/register" className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-4 py-2">
            Get Started
          </Link>
        </nav>
      </header>

      <main className="flex-1">
        <section className="px-6 lg:px-12 py-24 md:py-32 max-w-5xl mx-auto text-center space-y-8">
          <h1 className="text-5xl md:text-7xl font-display font-extrabold tracking-tight text-foreground leading-tight">
            The Agricultural Engine <br className="hidden md:block"/> of West Africa
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Enterprise-grade commodity exchange and produce marketplace. 
            Connect with verified buyers, secure escrow payments, and scale your agribusiness.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link href="/register" className="w-full sm:w-auto inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors bg-primary text-primary-foreground hover:bg-primary/90 h-11 px-8">
              Open an Account
            </Link>
            <Link href="/bartar" className="w-full sm:w-auto inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors border border-input bg-background hover:bg-accent hover:text-accent-foreground h-11 px-8">
              Explore Bartar Exchange
            </Link>
          </div>
        </section>

        {listings.length > 0 && (
          <section className="px-6 lg:px-12 py-16 max-w-7xl mx-auto">
            <div className="flex items-center gap-3 mb-8">
              <Package className="h-6 w-6 text-primary" />
              <h2 className="text-3xl font-display font-bold">Available Commodities</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {listings.map((item) => (
                <Link key={item.id} href={`/bartar/listings/${item.id}`}>
                  <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                    <CardContent className="p-4 space-y-3">
                      <div className="aspect-video bg-muted rounded-md flex items-center justify-center text-muted-foreground text-sm">
                        {item.imageUrls?.[0] ? (
                          <img src={item.imageUrls[0]} alt={item.commodity} className="w-full h-full object-cover rounded-md" />
                        ) : (
                          <span className="text-4xl font-bold text-muted-foreground/30">{item.commodity?.[0]}</span>
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold truncate">{item.commodity}</h3>
                        <p className="text-sm text-muted-foreground truncate">
                          {item.originCountry} {item.qualityGrade ? `• ${item.qualityGrade}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-primary">
                          {item.currency || "USD"} {Number(item.price).toLocaleString()}
                        </span>
                        <span className="text-xs text-muted-foreground">/ {item.unit}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{item.quantity} {item.unit} available</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="bg-card border-y border-border py-24">
          <div className="max-w-4xl mx-auto px-6 lg:px-12 text-center space-y-6">
            <img src="/bartar-logo.png" alt="Bartar" className="h-16 w-16 mx-auto" />
            <h2 className="text-4xl font-display font-bold">Bartar Commodity Exchange</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Institutional trading for sesame, ginger, cocoa, and cashew. Backed by bank-grade escrow and strict KYC verification.
            </p>
          </div>
        </section>
      </main>

      <footer className="py-8 px-6 lg:px-12 border-t border-border bg-card text-center text-sm text-muted-foreground">
        <p>© {new Date().getFullYear()} Bartar Exchange. All rights reserved.</p>
      </footer>
    </div>
  );
}
