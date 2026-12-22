import { useEffect, useState } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import { AlertTriangle, Archive, ArrowLeft, Clock, DollarSign, MapPin, RotateCcw, Settings, Tag, Trash2, User } from "lucide-react"
import { Button } from "../../components/ui/button"
import { Badge } from "../../components/ui/badge"
import { ConfirmModal } from "../../components/ConfirmModal"
import { useToast } from "../../contexts/ToastContext"
import { deleteListing, fetchListingDetail, restoreListing, type AdminListingDetail, updateListingStatus } from "../../lib/listings"
import { logAdminAction } from "../../lib/audit"
import { useAdminAuth } from "../../contexts/AdminAuthContext"

const formatCurrency = (amount: number, currency = "USD") => new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
}).format(amount || 0)

const formatDate = (value: string | null) => {
    if (!value) return "—"
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString()
}


const DELETE_REASON_PRESETS = [
    "Policy violation",
    "Duplicate listing",
    "Incomplete or inaccurate details",
    "Prohibited content",
    "Requested by healer",
]

export function ListingDetail() {
    const { user: admin } = useAdminAuth()
    const { id } = useParams()
    const [searchParams] = useSearchParams()
    const source = searchParams.get("source") === "retreat" ? "retreat" : "session"
    const [data, setData] = useState<AdminListingDetail | null>(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
    const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false)
    const [deleteReason, setDeleteReason] = useState("")
    const { showToast } = useToast()

    useEffect(() => {
        if (!id) return
        let mounted = true

        const load = async () => {
            try {
                setLoading(true)
                setError(null)
                const result = await fetchListingDetail(id, source)
                if (!mounted) return
                setData(result)
            } catch (err: any) {
                console.error("Failed to load listing detail:", err)
                if (!mounted) return
                setError(err?.response?.data?.error || err?.message || "Failed to load listing detail")
            } finally {
                if (mounted) setLoading(false)
            }
        }

        load()
        return () => { mounted = false }
    }, [id, source])

    const handleStatusChange = async (nextStatus: AdminListingDetail["status"]) => {
        if (!id || !data) return
        try {
            setSaving(true);
            await updateListingStatus(id, source, nextStatus);

            // Log the action to the audit trail
            if (admin) {
                await logAdminAction({
                    adminId: admin.uid,
                    adminEmail: admin.email || "unknown",
                    action: 'UPDATE_LISTING_STATUS',
                    module: 'Listings',
                    targetId: id || 'unknown',
                    targetName: String(data.title || 'Unknown'),
                    changes: { 
                        previousStatus: data.status,
                        newStatus: nextStatus,
                        source: data.source
                    }
                });
            }

            setData((prev) => prev ? { ...prev, status: nextStatus } : prev)
            showToast(`Listing status updated to ${nextStatus}.`, "success")
        } catch (err: any) {
            console.error("Failed to update listing status:", err)
            showToast(err?.response?.data?.error || err?.message || "Failed to update listing status", "error")
        } finally {
            setSaving(false)
        }
    }

    const handleDeleteConfirm = async () => {
        if (!id || !data) return
        try {
            setSaving(true)
            const deleted = await deleteListing(id, source, {
                reason: deleteReason.trim() || undefined,
                deletedBy: admin?.email || admin?.uid || undefined,
            })

            if (admin) {
                await logAdminAction({
                    adminId: admin.uid,
                    adminEmail: admin.email || "unknown",
                    action: 'DELETE_LISTING',
                    module: 'Listings',
                    targetId: id,
                    targetName: String(data.title || 'Unknown'),
                    changes: {
                        previousStatus: data.status,
                        newStatus: 'Deleted',
                        reason: deleteReason.trim() || null,
                        source: data.source,
                    }
                })
            }

            setData((prev) => prev ? {
                ...prev,
                status: 'Deleted',
                deletedAt: deleted.deletedAt,
                deletedBy: deleted.deletedBy,
                deletedReason: deleted.deletedReason,
                canDelete: false,
            } : prev)
            setIsDeleteModalOpen(false)
            setDeleteReason("")
            showToast("Listing deleted. Historical booking records remain viewable.", "success")
        } catch (err: any) {
            console.error("Failed to delete listing:", err)
            showToast(err?.response?.data?.error || err?.message || "Failed to delete listing", "error")
        } finally {
            setSaving(false)
        }
    }

    const handleRestoreConfirm = async () => {
        if (!id || !data) return
        try {
            setSaving(true)
            const restored = await restoreListing(id, source, admin?.email || admin?.uid || undefined)

            if (admin) {
                await logAdminAction({
                    adminId: admin.uid,
                    adminEmail: admin.email || "unknown",
                    action: 'RESTORE_LISTING',
                    module: 'Listings',
                    targetId: id,
                    targetName: String(data.title || 'Unknown'),
                    changes: {
                        previousStatus: 'Deleted',
                        newStatus: restored.status,
                        source: data.source,
                    }
                })
            }

            setData((prev) => prev ? {
                ...prev,
                status: restored.status,
                deletedAt: null,
                deletedBy: null,
                deletedReason: null,
                canDelete: (prev.activeBookingCount || 0) === 0,
            } : prev)
            setIsRestoreModalOpen(false)
            if (restored.restoredAsHiddenDueToLimit) {
                showToast("Listing restored as Hidden because the healer has reached their free account listing limit.", "success")
            } else {
                showToast(`Listing restored to ${restored.status}.`, "success")
            }
        } catch (err: any) {
            console.error("Failed to restore listing:", err)
            showToast(err?.response?.data?.error || err?.message || "Failed to restore listing", "error")
        } finally {
            setSaving(false)
        }
    }

    const isDeleted = data?.status === "Deleted"
    const activeBookingCount = data?.activeBookingCount ?? 0

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-4">
                <Button variant="outline" size="icon" asChild>
                    <Link to="/listings">
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div className="flex-1 min-w-[200px]">
                    <div className="flex flex-wrap items-center gap-3">
                        <h2 className="text-2xl font-bold tracking-tight">{String(data?.title || "Listing Details")}</h2>
                        {data && (
                            isDeleted ? (
                                <Badge className="bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700">
                                    Deleted
                                </Badge>
                            ) : (
                                <Badge variant={data.status === "Active" ? "outline" : data.status === "Pending" ? "secondary" : "destructive"}>
                                    {String(data.status || 'Pending')}
                                </Badge>
                            )
                        )}
                        {data && <Badge variant="secondary">{String(data.source === "retreat" ? "Retreat" : "Session")}</Badge>}
                    </div>
                    <p className="text-muted-foreground text-sm">Listing ID: {id}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {!isDeleted && (
                        <>
                            <Button variant="outline" type="button" onClick={() => data && window.open(`/listings/${data.id}?source=${data.source}`, "_blank")}>Preview Route</Button>
                            <Button
                                variant={data?.status === "Hidden" ? "outline" : "secondary"}
                                type="button"
                                disabled={!data || saving}
                                onClick={() => handleStatusChange(data?.status === "Hidden" ? "Active" : "Hidden")}
                            >
                                {saving ? "Saving..." : data?.status === "Hidden" ? "Unhide Listing" : "Hide Listing"}
                            </Button>
                            <Button
                                variant="destructive"
                                type="button"
                                disabled={!data || saving || activeBookingCount > 0}
                                onClick={() => setIsDeleteModalOpen(true)}
                                title={activeBookingCount > 0 ? `Cannot delete: ${activeBookingCount} active or unfinished booking(s)` : "Delete this listing"}
                            >
                                <Trash2 className="h-4 w-4 mr-1.5" />
                                Delete Listing
                            </Button>
                        </>
                    )}
                    {isDeleted && (
                        <Button
                            variant="outline"
                            type="button"
                            disabled={!data || saving}
                            onClick={() => setIsRestoreModalOpen(true)}
                        >
                            <RotateCcw className="h-4 w-4 mr-1.5" />
                            Restore Listing
                        </Button>
                    )}
                </div>
            </div>

            {isDeleted && data && (
                <div className="rounded-xl border border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900/60 px-4 py-3 text-sm text-zinc-700 dark:text-zinc-300 flex items-start gap-3">
                    <Archive className="h-5 w-5 shrink-0 mt-0.5 text-zinc-500" />
                    <div className="space-y-1">
                        <p className="font-semibold">This listing has been deleted, is hidden from Seekers, and appears as Removed by Admin to the Healer.</p>
                        <p className="text-xs text-muted-foreground">
                            Historical records and booking activity remain viewable below.
                            {data.deletedAt ? ` Deleted on ${formatDate(data.deletedAt)}` : ""}
                            {data.deletedBy ? ` by ${data.deletedBy}` : ""}
                            {data.deletedReason ? ` — Reason: ${data.deletedReason}` : ""}
                        </p>
                    </div>
                </div>
            )}

            {!isDeleted && data && activeBookingCount > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200 flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <div>
                        <p className="font-semibold">
                            Deletion disabled: {activeBookingCount} active or unfinished booking{activeBookingCount === 1 ? "" : "s"} found.
                        </p>
                        <p className="text-xs opacity-90">
                            All bookings for this listing must be completed, cancelled, or refunded before it can be deleted.
                        </p>
                    </div>
                </div>
            )}

            {loading && <div className="rounded-2xl bg-white dark:bg-[#111C44] p-6 text-sm text-[#A3AED0]">Loading listing details...</div>}
            {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">{error}</div>}

            {!loading && !error && data && (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    <div className="col-span-full lg:col-span-2 space-y-6">
                        <div className="border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm rounded-xl p-6">
                            <h3 className="font-semibold mb-4 text-lg">Listing Details</h3>

                            <div className="grid grid-cols-2 gap-y-4 mb-6">
                                <div>
                                    <span className="text-sm text-muted-foreground flex items-center gap-2 mb-1">
                                        <User className="h-4 w-4" /> Healer
                                    </span>
                                    <span className="font-medium text-primary">{String(data.healerName || '—')}</span>
                                </div>
                                <div>
                                    <span className="text-sm text-muted-foreground flex items-center gap-2 mb-1">
                                        <Tag className="h-4 w-4" /> Category
                                    </span>
                                    <span className="font-medium">{String(data.category || '—')}</span>
                                </div>
                                <div>
                                    <span className="text-sm text-muted-foreground flex items-center gap-2 mb-1">
                                        <DollarSign className="h-4 w-4" /> Price
                                    </span>
                                    <span className="font-medium">{formatCurrency(data.price, data.currency)}</span>
                                </div>
                                <div>
                                    <span className="text-sm text-muted-foreground flex items-center gap-2 mb-1">
                                        <Clock className="h-4 w-4" /> Duration
                                    </span>
                                    <span className="font-medium">{data.durationMinutes ? `${data.durationMinutes} minutes` : "—"}</span>
                                </div>
                                <div>
                                    <span className="text-sm text-muted-foreground flex items-center gap-2 mb-1">
                                        <MapPin className="h-4 w-4" /> Location
                                    </span>
                                    <span className="font-medium">{String(data.location || "—")}</span>
                                </div>
                                <div>
                                    <span className="text-sm text-muted-foreground flex items-center gap-2 mb-1">Created</span>
                                    <span className="font-medium">{formatDate(data.createdAt)}</span>
                                </div>
                            </div>

                            <h4 className="font-medium text-sm text-muted-foreground mb-2">Description</h4>
                            <p className="text-sm leading-relaxed mb-6 whitespace-pre-wrap">
                                {String(data.description || "No description found in the backend listing record.")}
                            </p>

                            {Array.isArray(data.bookingPerks) && data.bookingPerks.length > 0 && (
                                <div className="mb-6">
                                    <h4 className="font-medium text-sm text-muted-foreground mb-2">Complimentary Perks &amp; Freebies</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {data.bookingPerks.map((perk, index) => (
                                            <Badge key={`${perk}-${index}`} variant="secondary" className="bg-cyan-50 text-cyan-800 border border-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-200 dark:border-cyan-500/30">
                                                {perk}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <h4 className="font-medium text-sm text-muted-foreground mb-2 mt-4">Required Information from Seeker</h4>
                            {Array.isArray(data.requiredInformation) && data.requiredInformation.length > 0 ? (
                                <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                                    {data.requiredInformation.map((item, index) => <li key={`${String(item)}-${index}`}>{String(item)}</li>)}
                                </ul>
                            ) : (
                                <p className="text-sm text-muted-foreground">No required information is stored for this listing.</p>
                            )}
                        </div>

                        <div className="border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm rounded-xl p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-semibold text-lg">Recent Booking Activity</h3>
                            </div>
                            <div className="space-y-4">
                                {Array.isArray(data.recentBookings) && data.recentBookings.length > 0 ? data.recentBookings.map((booking) => (
                                    <div key={booking.id} className="flex justify-between border-b pb-4 last:border-0 border-border">
                                        <div>
                                            <p className="text-sm font-medium">{String(booking.seekerName || "Unknown seeker")}</p>
                                            <p className="text-xs text-muted-foreground">
                                                Status: {typeof booking.status === 'string' ? booking.status : 'unknown'}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-sm font-medium block">{formatCurrency(booking.amount)}</span>
                                            <span className="text-xs text-muted-foreground">{formatDate(booking.sessionDate || booking.createdAt)}</span>
                                        </div>
                                    </div>
                                )) : (
                                    <p className="text-sm text-muted-foreground">No bookings found for this listing yet.</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="col-span-full lg:col-span-1 space-y-6">
                        <div className="border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm rounded-xl p-6">
                            <h3 className="font-semibold mb-4 text-lg flex items-center gap-2">
                                <Settings className="h-5 w-5" /> Admin Controls
                            </h3>

                            <div className="space-y-4">
                                <div>
                                    <label className="text-sm font-medium mb-1 block">Override Status</label>
                                    <select
                                        value={String(data.status || 'Pending')}
                                        onChange={(e) => handleStatusChange(e.target.value as AdminListingDetail["status"])}
                                        className="w-full border rounded-md p-2 bg-background text-sm disabled:opacity-60"
                                        disabled={saving || isDeleted}
                                    >
                                        {isDeleted && <option value="Deleted">Deleted</option>}
                                        <option value="Active">Active</option>
                                        <option value="Pending">Pending Review</option>
                                        <option value="Rejected">Rejected</option>
                                        <option value="Hidden">Hidden</option>
                                    </select>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {isDeleted
                                            ? "Restore this listing before changing its status."
                                            : "Changes are saved immediately to the backend listing record."}
                                    </p>
                                </div>

                                <div className="pt-4 border-t text-sm text-muted-foreground space-y-2">
                                    <p>Featured: <span className="font-medium text-foreground">{data.featured ? "Yes" : "No"}</span></p>
                                    <p>Healer Email: <span className="font-medium text-foreground break-all">{String(data.healerEmail || "—")}</span></p>
                                </div>
                            </div>
                        </div>

                        <div className="border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm rounded-xl p-6">
                            <h3 className="font-semibold mb-4">Performance Metrics</h3>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-muted-foreground">Total Bookings</span>
                                    <span className="font-medium bg-muted px-2 py-1 rounded">{String(data.performance.totalBookings || 0)}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-muted-foreground">Completion Rate</span>
                                    <span className="font-medium bg-muted px-2 py-1 rounded">{String(data.performance.completionRate || 0)}%</span>
                                </div>
                                <div className="flex justify-between items-center text-sm border-t pt-3">
                                    <span className="text-muted-foreground">Earned (All Time)</span>
                                    <span className="font-medium">{formatCurrency(data.performance.totalRevenue, data.currency)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmModal
                isOpen={isDeleteModalOpen}
                onClose={() => {
                    setIsDeleteModalOpen(false)
                    setDeleteReason("")
                }}
                onConfirm={handleDeleteConfirm}
                title="Delete Listing"
                description="This listing will be hidden from Seekers and displayed as Removed by Admin in the Healer's dashboard along with your reason. Historical booking records remain viewable, and you can restore it later."
                confirmText="Delete Listing"
                variant="destructive"
                isLoading={saving}
                confirmDisabled={!deleteReason.trim()}
            >
                <div className="space-y-2.5">
                    <div>
                        <p className="text-xs font-medium text-muted-foreground mb-1.5">Quick reasons</p>
                        <div className="flex flex-wrap gap-1.5">
                            {DELETE_REASON_PRESETS.map((preset) => (
                                <button
                                    key={preset}
                                    type="button"
                                    onClick={() => setDeleteReason(preset)}
                                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                                        deleteReason.trim() === preset
                                            ? "bg-red-50 border-red-300 text-red-700 dark:bg-red-900/30 dark:border-red-700 dark:text-red-300 font-semibold"
                                            : "border-slate-200 dark:border-white/10 text-muted-foreground hover:bg-muted"
                                    }`}
                                >
                                    {preset}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="delete-listing-reason" className="text-xs font-medium text-muted-foreground">
                            Reason for deletion <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            id="delete-listing-reason"
                            rows={3}
                            value={deleteReason}
                            onChange={(e) => setDeleteReason(e.target.value)}
                            placeholder="Explain why this listing is being removed (visible to the healer)..."
                            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-background px-3 py-2 text-sm outline-none focus:border-[#4318FF]"
                        />
                    </div>
                </div>
            </ConfirmModal>

            <ConfirmModal
                isOpen={isRestoreModalOpen}
                onClose={() => setIsRestoreModalOpen(false)}
                onConfirm={handleRestoreConfirm}
                title="Restore Listing"
                description="Restore this listing back to its previous status? It will reappear in active management views."
                confirmText="Restore Listing"
                variant="default"
                isLoading={saving}
            />
        </div>
    )
}