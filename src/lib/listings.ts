import api from './api';

export type AdminListing = {
  id: string;
  source: 'session' | 'retreat';
  title: string;
  healerId: string | null;
  healerName: string;
  category: string | string[];
  price: number;
  currency: string;
  status: 'Active' | 'Pending' | 'Rejected' | 'Hidden' | 'Deleted';
  rating: number;
  createdAt: string | null;
  featured: boolean;
  location?: string;
  deletedAt?: string | null;
  deletedBy?: string | null;
  deletedReason?: string | null;
  previousStatus?: string | null;
};

export type ListingFilters = {
  q?: string;
  status?: '' | 'Active' | 'Pending' | 'Rejected' | 'Hidden' | 'Deleted';
  source?: '' | 'session' | 'retreat';
};

export type AdminListingDetail = AdminListing & {
  healerEmail: string;
  description: string;
  durationMinutes: number;
  requiredInformation: string[];
  bookingPerks?: string[];
  images: string[];
  revisionHistory: Array<Record<string, unknown>>;
  activeBookingCount?: number;
  canDelete?: boolean;
  performance: {
    totalBookings: number;
    completionRate: number;
    totalRevenue: number;
  };
  recentBookings: Array<{
    id: string;
    amount: number;
    createdAt: string | null;
    sessionDate: string | null;
    status: string;
    seekerName: string | null;
    healerName: string | null;
  }>;
  rawListing?: Record<string, unknown>;
};

export async function fetchListings(filters: ListingFilters = {}) {
  const { data } = await api.get<{ success: boolean; results: AdminListing[] }>('/api/listings', {
    params: {
      q: filters.q || undefined,
      status: filters.status || undefined,
      source: filters.source || undefined,
    },
  });
  return data.results || [];
}

export async function fetchListingDetail(id: string, source: 'session' | 'retreat') {
  const { data } = await api.get<{ success: boolean; data: AdminListingDetail }>(`/api/listings/${id}`, {
    params: { source },
  });
  return data.data;
}

export async function updateListingStatus(id: string, source: 'session' | 'retreat', status: AdminListing['status']) {
  const { data } = await api.patch<{ success: boolean; data: { id: string; source: string; status: AdminListing['status']; updatedAt: string } }>(`/api/listings/${id}/status`, {
    source,
    status,
  });
  return data.data;
}

export async function deleteListing(
  id: string,
  source: 'session' | 'retreat',
  options: { reason?: string; deletedBy?: string } = {}
) {
  const { data } = await api.delete<{
    success: boolean;
    data: {
      id: string;
      source: string;
      status: 'Deleted';
      previousStatus: string;
      deletedAt: string;
      deletedBy: string | null;
      deletedReason: string | null;
    };
  }>(`/api/listings/${id}`, {
    params: { source },
    data: {
      source,
      reason: options.reason || undefined,
      deletedBy: options.deletedBy || undefined,
    },
  });
  return data.data;
}

export async function restoreListing(
  id: string,
  source: 'session' | 'retreat',
  restoredBy?: string
) {
  const { data } = await api.patch<{
    success: boolean;
    data: {
      id: string;
      source: string;
      status: AdminListing['status'];
      restoredAsHiddenDueToLimit?: boolean;
      restoredAt: string;
      restoredBy: string | null;
    };
  }>(`/api/listings/${id}/restore`, {
    source,
    restoredBy: restoredBy || undefined,
  });
  return data.data;
}
