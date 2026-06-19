import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { fetchMyListings, deleteListing, updateListing } from "@/lib/bartar-api";
import { PlusCircle, Package, Edit, Trash2, AlertTriangle, Loader2, ImageIcon, Upload, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { customFetch } from "@workspace/api-client-react";

const STATUS_BADGES: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  ACTIVE: { label: "Active", variant: "default" },
  PENDING: { label: "Pending Review", variant: "secondary" },
  SOLD: { label: "Sold", variant: "outline" },
  INACTIVE: { label: "Inactive", variant: "outline" },
  REJECTED: { label: "Rejected", variant: "destructive" },
};

export default function MyListingsPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingListing, setEditingListing] = useState<any | null>(null);
  const [editImageUrls, setEditImageUrls] = useState<string[]>([]);
  const [uploadingEditImages, setUploadingEditImages] = useState(false);
  const [savingImages, setSavingImages] = useState(false);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  const handleEditImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;

    const remaining = 4 - editImageUrls.length;
    const toUpload = Array.from(files).slice(0, remaining);

    setUploadingEditImages(true);
    try {
      for (const file of toUpload) {
        const formData = new FormData();
        formData.append("file", file);
        const result = await customFetch<{ url: string; key: string }>(
          "/api/v1/bartar/listings/images/upload",
          { method: "POST", body: formData }
        );
        setEditImageUrls((prev) => [...prev, result.url]);
      }
      toast.success("Images uploaded");
    } catch (err: any) {
      toast.error(err?.data?.error ?? err.message);
    } finally {
      setUploadingEditImages(false);
      if (editFileInputRef.current) editFileInputRef.current.value = "";
    }
  };

  const removeEditImage = (index: number) => {
    setEditImageUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const openEditModal = (listing: any) => {
    setEditingListing(listing);
    setEditImageUrls(listing.imageUrls ?? []);
  };

  const saveImages = async () => {
    if (!editingListing) return;
    setSavingImages(true);
    try {
      await updateListing(editingListing.id, { imageUrls: editImageUrls.length > 0 ? editImageUrls : null });
      toast.success("Images updated");
      queryClient.invalidateQueries({ queryKey: ["my-bartar-listings"] });
      setEditingListing(null);
    } catch (err: any) {
      toast.error(err?.data?.error ?? err.message);
    } finally {
      setSavingImages(false);
    }
  };

  const { data, isLoading, error } = useQuery({
    queryKey: ["my-bartar-listings"],
    queryFn: fetchMyListings,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteListing(id),
    onSuccess: () => {
      toast.success("Listing deleted");
      queryClient.invalidateQueries({ queryKey: ["my-bartar-listings"] });
    },
    onError: (err: any) => toast.error(err?.data?.error ?? err.message),
    onSettled: () => setDeletingId(null),
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-36" />
        </div>
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
      </div>
    );
  }

  const listings = data?.data ?? [];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">My Listings</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your commodity listings on the exchange</p>
        </div>
        <Button onClick={() => setLocation("/bartar/listings/new")} data-testid="button-create-listing">
          <PlusCircle className="h-4 w-4 mr-2" />
          Create Listing
        </Button>
      </div>

      {error && (
        <Card className="border-destructive/50">
          <CardContent className="flex items-center gap-3 p-4">
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
            <p className="text-sm text-destructive">Failed to load listings. Please try again.</p>
          </CardContent>
        </Card>
      )}

      {listings.length === 0 && !error ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-20 text-center">
            <Package className="h-16 w-16 text-muted-foreground/20 mb-4" />
            <h2 className="text-xl font-semibold mb-2">No listings yet</h2>
            <p className="text-muted-foreground text-sm mb-6">Create your first commodity listing to start trading.</p>
            <Button onClick={() => setLocation("/bartar/listings/new")}>
              <PlusCircle className="h-4 w-4 mr-2" />
              Create Your First Listing
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {listings.map((listing) => {
            const badgeCfg = STATUS_BADGES[listing.status] ?? { label: listing.status, variant: "outline" as const };
            return (
              <Card key={listing.id} className="hover:border-primary/30 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      <div className="h-16 w-16 rounded-lg bg-muted overflow-hidden shrink-0">
                        {listing.imageUrls?.[0] ? (
                          <img src={listing.imageUrls[0]} alt={listing.commodity} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-muted-foreground/40">
                            <ImageIcon className="h-6 w-6" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-foreground text-lg">{listing.commodity}</h3>
                        <Badge variant={badgeCfg.variant}>{badgeCfg.label}</Badge>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <span>{listing.quantityKg?.toLocaleString()} kg</span>
                        <span>{listing.currency} {listing.pricePerKg?.toLocaleString()}/kg</span>
                        {listing.qualityGrade && <span>Grade: {listing.qualityGrade}</span>}
                        {listing.originCountry && <span>{listing.originCountry}</span>}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1.5">
                        Created {new Date(listing.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditModal(listing)}
                        title="Edit images"
                      >
                        <ImageIcon className="h-4 w-4 mr-1" />
                        Images
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setLocation(`/bartar/listings/${listing.id}`)}
                        data-testid={`button-view-${listing.id}`}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            data-testid={`button-delete-${listing.id}`}
                          >
                            {deletingId === listing.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Listing</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete this {listing.commodity} listing? This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => { setDeletingId(listing.id); deleteMutation.mutate(listing.id); }}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Edit Images Dialog */}
      <Dialog open={!!editingListing} onOpenChange={(o) => { if (!o) setEditingListing(null); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Manage Images</DialogTitle>
            <DialogDescription>
              Update images for {editingListing?.commodity}. Maximum 4 images.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex flex-wrap gap-3">
              {editImageUrls.map((url, idx) => (
                <div key={idx} className="relative h-24 w-24 rounded-lg overflow-hidden border border-border group">
                  <img src={url} alt={`Image ${idx + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeEditImage(idx)}
                    className="absolute top-1 right-1 bg-black/60 rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="h-4 w-4 text-white" />
                  </button>
                </div>
              ))}
              {editImageUrls.length < 4 && (
                <button
                  type="button"
                  onClick={() => editFileInputRef.current?.click()}
                  disabled={uploadingEditImages}
                  className="h-24 w-24 rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center gap-1 text-muted-foreground hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
                >
                  {uploadingEditImages ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <>
                      <Upload className="h-6 w-6" />
                      <span className="text-xs">{editImageUrls.length}/4</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <input
              ref={editFileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleEditImageUpload}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingListing(null)}>Cancel</Button>
            <Button onClick={saveImages} disabled={savingImages}>
              {savingImages ? "Saving..." : "Save Images"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
