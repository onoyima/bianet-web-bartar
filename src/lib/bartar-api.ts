import { customFetch } from "@workspace/api-client-react";

export interface Conversation {
  tradeId: string;
  otherUserId: string;
  otherUser: {
    firstName: string;
    lastName: string;
    businessName: string | null;
    role: string;
  };
  lastMessage: {
    content: string;
    createdAt: string;
  };
  unread: boolean;
}

export async function fetchConversations(): Promise<Conversation[]> {
  const res = await customFetch<{ data: Conversation[] }>("/api/v1/messages/conversations");
  return res.data;
}

export async function updateDealMilestone(
  dealId: string,
  milestoneIndex: number,
  action: "PAID" | "RELEASED",
) {
  return customFetch(`/api/v1/bartar/deals/${dealId}/milestones`, {
    method: "POST",
    body: JSON.stringify({ milestoneIndex, action }),
  });
}

export async function updateListing(listingId: string, data: Record<string, unknown>) {
  return customFetch(`/api/v1/bartar/listings/${listingId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export interface BartarListing {
  id: string;
  sellerId: string;
  commodity: string;
  quantityKg: number;
  pricePerKg: number;
  currency: string;
  qualityGrade: string | null;
  originCountry: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  imageUrls?: string[] | null;
}

export interface ListingsResponse {
  data: BartarListing[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export async function fetchMyListings(): Promise<ListingsResponse> {
  return customFetch<ListingsResponse>("/api/v1/bartar/my-listings");
}

export async function deleteListing(listingId: string) {
  return customFetch(`/api/v1/bartar/listings/${listingId}`, {
    method: "DELETE",
  });
}

export interface PaymentInitResponse {
  authorizationUrl: string;
  reference: string;
}

export async function initializePayment(escrowId: string): Promise<PaymentInitResponse> {
  return customFetch("/api/v1/payments/initialize", {
    method: "POST",
    body: JSON.stringify({ escrowId }),
  });
}

export async function raiseDealDispute(dealId: string, reason: string) {
  return customFetch(`/api/v1/bartar/deals/${dealId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "DISPUTED", reason }),
  });
}
