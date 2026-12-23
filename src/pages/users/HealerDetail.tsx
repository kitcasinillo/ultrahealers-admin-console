import { useEffect, useState } from "react"
import { useParams, Link, useNavigate } from "react-router-dom"
import { AlertTriangle, ArrowLeft, Award, Briefcase, Calendar, Clock, ExternalLink, FileText, GraduationCap, History, Mail, MapPin, MoreVertical, RotateCcw, ShieldCheck, ShieldOff, Trash2, User } from "lucide-react"
import { Button } from "../../components/ui/button"
import { Badge } from "../../components/ui/badge"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "../../components/ui/dialog"
import { useToast } from "../../contexts/ToastContext"
import {
    fetchHealerDetail,
    permanentDeleteHealer,
    type AdminHealerDetail,
    updateHealerSoftDelete,
    updateHealerSuspension,
    updateHealerVerification,
} from "../../lib/users"
import { logAdminAction } from "../../lib/audit"
import { useAdminAuth } from "../../contexts/AdminAuthContext"
import { Pagination } from "../../components/common/Pagination"

const formatCurrency = (amount: number) => new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
}).format(amount || 0)

const formatDate = (value: string | null) => {
    if (!value) return "—"
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString()
}


const formatBookingStatus = (status: string) => {
    const normalized = String(status || "unknown").toLowerCase()
    switch (normalized) {
        case "completed":
            return { label: "Completed", className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20" }
        case "confirmed":
            return { label: "Confirmed", className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20" }
        case "pending_confirmation":
        case "pending":
        case "created":
            return { label: "Pending", className: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20" }
        case "cancelled":
        case "canceled":
            return { label: "Cancelled", className: "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20" }
        case "refunded":
            return { label: "Refunded", className: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20" }
        default:
            return { label: normalized.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), className: "bg-slate-50 text-slate-600 border-slate-200 dark:bg-white/5 dark:text-slate-300 dark:border-white/10" }
    }
}

export function HealerDetail() {
    const { user: admin } = useAdminAuth()
    const { id } = useParams()
    const navigate = useNavigate()
    const [data, setData] = useState<AdminHealerDetail | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)
    const [suspendModalOpen, setSuspendModalOpen] = useState(false)
    const [suspendReason, setSuspendReason] = useState("")
    const [deleteModalOpen, setDeleteModalOpen] = useState(false)
    const [deleteReason, setDeleteReason] = useState("")
    const [verifyModalOpen, setVerifyModalOpen] = useState(false)
    const [verifyTargetStatus, setVerifyTargetStatus] = useState<"verified" | "rejected" | "unverified">("verified")
    const [verifyReason, setVerifyReason] = useState("")
    const [permanentDeleteModalOpen, setPermanentDeleteModalOpen] = useState(false)
    const [permanentConfirmText, setPermanentConfirmText] = useState("")
    const { showToast } = useToast()
    const [currentPage, setCurrentPage] = useState(1)
    const ITEMS_PER_PAGE = 5
    const [credentialsPage, setCredentialsPage] = useState(1)
    const CREDENTIALS_PER_PAGE = 3

    useEffect(() => {
        if (!id) return
        setCredentialsPage(1)
        setCurrentPage(1)
        let mounted = true

        const load = async () => {
            try {
                setLoading(true)
                setError(null)
                const result = await fetchHealerDetail(id)
                if (!mounted) return
                setData(result)
            } catch (err: any) {
                console.error("Failed to load healer detail:", err)
                if (!mounted) return
                setError(err?.response?.data?.error || err?.message || "Failed to load healer detail")
            } finally {
                if (mounted) setLoading(false)
            }
        }

        load()
        return () => { mounted = false }
    }, [id])

    const handleSuspendConfirm = async () => {
        if (!id || !data) return

        const currentStatus = data.status
        const shouldSuspend = currentStatus !== "Suspended"
        const reason = shouldSuspend ? suspendReason.trim() || undefined : undefined

        if (shouldSuspend && !reason) {
            showToast("Please provide a reason for suspending this healer account.", "error")
            return
        }

        try {
            setSaving(true)
            const result = await updateHealerSuspension(id, shouldSuspend, reason)

            // Update local state first
            setData((prev) => prev ? { ...prev, status: result.status as AdminHealerDetail["status"] } : prev)
            showToast(shouldSuspend ? "Healer suspended." : "Healer reactivated.", "success")
            setSuspendModalOpen(false)
            setSuspendReason("")

            // Log the action to the audit trail (fire-and-forget, don't block UI)
            if (admin) {
                const auditAction = shouldSuspend ? "SUSPEND_HEALER" : "REACTIVATE_HEALER"
                logAdminAction({
                    adminId: admin.uid,
                    adminEmail: admin.email || "unknown",
                    action: auditAction,
                    module: "Healers",
                    targetId: id,
                    targetName: data.name,
                    reason,
                    changes: {
                        previousStatus: currentStatus,
                        newStatus: result.status
                    }
                }).catch((logErr) => console.error("Audit log failed:", logErr))
            }
        } catch (err: any) {
            console.error("Failed to update healer suspension:", err)
            showToast(err?.response?.data?.error || err?.message || "Failed to update healer status", "error")
        } finally {
            setSaving(false)
        }
    }

    const handleSoftDeleteConfirm = async () => {
        if (!id || !data) return

        const currentStatus = data.status
        const shouldDelete = currentStatus !== "Deleted"
        const reason = shouldDelete ? deleteReason.trim() || undefined : undefined

        if (shouldDelete && !reason) {
            showToast("Please provide a reason for deleting this healer account.", "error")
            return
        }

        try {
            setSaving(true)
            const result = await updateHealerSoftDelete(id, shouldDelete, reason)

            setData((prev) => prev ? { ...prev, status: result.status as AdminHealerDetail["status"] } : prev)
            showToast(shouldDelete ? "Healer account soft-deleted." : "Healer account restored.", "success")
            setDeleteModalOpen(false)
            setDeleteReason("")

            if (admin) {
                const auditAction = shouldDelete ? "SOFT_DELETE_HEALER" : "RESTORE_HEALER"
                logAdminAction({
                    adminId: admin.uid,
                    adminEmail: admin.email || "unknown",
                    action: auditAction,
                    module: "Healers",
                    targetId: id,
                    targetName: data.name,
                    reason,
                    changes: {
                        previousStatus: currentStatus,
                        newStatus: result.status
                    }
                }).catch((logErr) => console.error("Audit log failed:", logErr))
            }
        } catch (err: any) {
            console.error("Failed to update healer soft delete:", err)
            showToast(err?.response?.data?.error || err?.message || "Failed to update healer deletion status", "error")
        } finally {
            setSaving(false)
        }
    }

    const handleVerificationConfirm = async () => {
        if (!id || !data) return

        const previousStatus = data.verificationStatus || (data.verified ? "verified" : "unverified")
        const reason = verifyReason.trim() || undefined
        const reasonRequired = verifyTargetStatus === "rejected" || verifyTargetStatus === "unverified"

        if (reasonRequired && !reason) {
            showToast(
                verifyTargetStatus === "rejected"
                    ? "Please provide feedback explaining why the verification is rejected."
                    : "Please provide a reason for revoking healer verification.",
                "error"
            )
            return
        }

        try {
            setSaving(true)
            const result = await updateHealerVerification(id, verifyTargetStatus, reason)

            setData((prev) =>
                prev
                    ? {
                          ...prev,
                          verified: result.verified,
                          verificationStatus: (result.verificationStatus as typeof prev.verificationStatus) || verifyTargetStatus,
                          verificationReason: result.reason ?? null,
                          verificationHistory: result.verificationHistory ?? prev.verificationHistory,
                      }
                    : prev
            )
            const label =
                verifyTargetStatus === "verified"
                    ? "Healer account approved & verified."
                    : verifyTargetStatus === "rejected"
                      ? "Healer verification rejected."
                      : "Healer account marked as unverified."
            showToast(result.emailSent ? `${label} Notification email sent.` : label, "success")
            setVerifyModalOpen(false)
            setVerifyReason("")

            if (admin) {
                logAdminAction({
                    adminId: admin.uid,
                    adminEmail: admin.email || "unknown",
                    action:
                        verifyTargetStatus === "verified"
                            ? "VERIFY_HEALER"
                            : verifyTargetStatus === "rejected"
                              ? "REJECT_HEALER_VERIFICATION"
                              : "UNVERIFY_HEALER",
                    module: "Healers",
                    targetId: id,
                    targetName: data.name,
                    reason,
                    changes: {
                        previousVerificationStatus: previousStatus,
                        newVerificationStatus: verifyTargetStatus,
                    },
                }).catch((logErr) => console.error("Audit log failed:", logErr))
            }
        } catch (err: any) {
            console.error("Failed to update healer verification:", err)
            showToast(err?.response?.data?.error || err?.message || "Failed to update verification status", "error")
        } finally {
            setSaving(false)
        }
    }

    const handlePermanentDeleteConfirm = async () => {
        if (!id || !data || permanentConfirmText.trim() !== "DELETE") return

        try {
            setSaving(true)
            const result = await permanentDeleteHealer(id)

            if (admin) {
                logAdminAction({
                    adminId: admin.uid,
                    adminEmail: admin.email || "unknown",
                    action: "PERMANENT_DELETE_HEALER",
                    module: "Healers",
                    targetId: id,
                    targetName: data.name,
                    metadata: {
                        deletedListings: result.deletedListings,
                        deletedRetreats: result.deletedRetreats,
                        authDeleted: result.authDeleted,
                    },
                }).catch((logErr) => console.error("Audit log failed:", logErr))
            }

            setPermanentDeleteModalOpen(false)
            setPermanentConfirmText("")
            showToast(
                result.accountDeleted === false
                    ? `Healer role permanently removed (${result.deletedListings} listing(s), ${result.deletedRetreats} retreat(s) archived & deactivated). Remaining role(s) preserved.`
                    : `Healer permanently deleted (${result.deletedListings} listing(s), ${result.deletedRetreats} retreat(s) archived & deactivated).`,
                "success"
            )
            navigate("/users/healers")
        } catch (err: any) {
            console.error("Failed to permanently delete healer:", err)
            showToast(err?.response?.data?.error || err?.message || "Failed to permanently delete healer", "error")
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" asChild>
                    <Link to="/users/healers">
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div className="flex-1">
                    <h2 className="text-2xl font-bold tracking-tight">Healer Details</h2>
                    <p className="text-muted-foreground text-sm">ID: {id}</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="relative group inline-flex">
                        <Button
                            variant="outline"
                            type="button"
                            onClick={() => showToast("Messaging feature will be available soon.", "info")}
                            title="Messaging feature will be available soon."
                            className="opacity-75"
                        >
                            <Mail className="h-4 w-4 mr-1.5" />
                            Message
                        </Button>
                        <div
                            role="tooltip"
                            className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-2 z-50 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 dark:bg-slate-800 dark:border dark:border-white/10"
                        >
                            Messaging feature will be available soon.
                        </div>
                    </div>
                    {(() => {
                        const vStatus = data?.verificationStatus || (data?.verified ? "verified" : "unverified")
                        if (vStatus === "verified") {
                            return (
                                <Button
                                    variant="outline"
                                    type="button"
                                    onClick={() => {
                                        setVerifyTargetStatus("unverified")
                                        setVerifyReason("")
                                        setVerifyModalOpen(true)
                                    }}
                                    disabled={loading || saving || !data || data?.status === "Deleted"}
                                >
                                    <ShieldOff className="h-4 w-4 mr-1.5" />
                                    Unverify
                                </Button>
                            )
                        }
                        return (
                            <>
                                <Button
                                    variant="default"
                                    type="button"
                                    onClick={() => {
                                        setVerifyTargetStatus("verified")
                                        setVerifyReason("")
                                        setVerifyModalOpen(true)
                                    }}
                                    disabled={loading || saving || !data || data?.status === "Deleted"}
                                >
                                    <ShieldCheck className="h-4 w-4 mr-1.5" />
                                    {vStatus === "pending_review" ? "Approve Verification" : "Verify Account"}
                                </Button>
                                {vStatus === "pending_review" && (
                                    <Button
                                        variant="outline"
                                        type="button"
                                        onClick={() => {
                                            setVerifyTargetStatus("rejected")
                                            setVerifyReason("")
                                            setVerifyModalOpen(true)
                                        }}
                                        disabled={loading || saving || !data || data?.status === "Deleted"}
                                    >
                                        <ShieldOff className="h-4 w-4 mr-1.5" />
                                        Reject
                                    </Button>
                                )}
                            </>
                        )
                    })()}
                    <Button
                        variant={data?.status === "Suspended" ? "outline" : "destructive"}
                        type="button"
                        onClick={() => {
                            setSuspendReason("")
                            setSuspendModalOpen(true)
                        }}
                        disabled={loading || saving || !data || data?.status === "Deleted"}
                    >
                        {saving ? "Saving..." : data?.status === "Suspended" ? "Reactivate" : "Suspend"}
                    </Button>
                    <Button
                        variant={data?.status === "Deleted" ? "outline" : "destructive"}
                        type="button"
                        onClick={() => {
                            setDeleteReason("")
                            setDeleteModalOpen(true)
                        }}
                        disabled={loading || saving || !data}
                    >
                        {data?.status === "Deleted" ? (
                            <>
                                <RotateCcw className="h-4 w-4 mr-1.5" />
                                Restore
                            </>
                        ) : (
                            <>
                                <Trash2 className="h-4 w-4 mr-1.5" />
                                Delete
                            </>
                        )}
                    </Button>
                    {data?.status === "Deleted" && (
                        <Button
                            variant="destructive"
                            type="button"
                            onClick={() => {
                                setPermanentConfirmText("")
                                setPermanentDeleteModalOpen(true)
                            }}
                            disabled={loading || saving}
                        >
                            <Trash2 className="h-4 w-4 mr-1.5" />
                            Delete Permanent
                        </Button>
                    )}
                    <Button variant="ghost" size="icon" disabled>
                        <MoreVertical className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {loading && <div className="rounded-2xl bg-white dark:bg-[#111C44] p-6 text-sm text-[#A3AED0]">Loading healer details...</div>}
            {error && <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">{error}</div>}

            {!loading && !error && data && (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    <div className="col-span-full lg:col-span-1 space-y-6">
                        <div className="border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm rounded-xl p-6 text-center">
                            <div className="w-24 h-24 bg-muted rounded-full mx-auto mb-4 overflow-hidden flex items-center justify-center">
                                {data.avatarUrl ? (
                                    <img src={data.avatarUrl} alt={data.name} className="h-full w-full object-cover" />
                                ) : (
                                    <User className="h-10 w-10 text-muted-foreground" />
                                )}
                            </div>
                            <h3 className="text-xl font-bold">{data.name}</h3>
                            <p className="text-muted-foreground text-sm mt-1">
                                Rating {data.rating ? data.rating.toFixed(1) : "—"} ({data.reviewCount || 0} reviews)
                            </p>
                            <div className="flex items-center justify-center gap-2 mt-4">
                                <Badge className={`font-bold uppercase text-[10px] px-2 py-0.5 rounded-full ${
                                    data.status === "Active" 
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800" 
                                    : data.status === "Suspended"
                                    ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800"
                                    : data.status === "Deleted"
                                    ? "bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700"
                                    : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800"
                                }`}>
                                    {data.status}
                                </Badge>
                                <Badge variant={data.subscription === "Premium" ? "default" : "secondary"}>{data.subscription}{data.subscription === "Premium" ? " 🏅" : ""}</Badge>
                                {(() => {
                                    const vStatus = data.verificationStatus || (data.verified ? "verified" : "unverified")
                                    const vClass =
                                        vStatus === "verified"
                                            ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800"
                                            : vStatus === "pending_review"
                                              ? "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/20 dark:text-cyan-300 dark:border-cyan-800"
                                              : vStatus === "rejected"
                                                ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800"
                                                : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800"
                                    const vLabel =
                                        vStatus === "verified"
                                            ? "Verified"
                                            : vStatus === "pending_review"
                                              ? "Pending Review"
                                              : vStatus === "rejected"
                                                ? "Rejected"
                                                : "Unverified"
                                    return (
                                        <Badge className={`font-bold uppercase text-[10px] px-2 py-0.5 rounded-full border ${vClass}`}>
                                            {vLabel}
                                        </Badge>
                                    )
                                })()}
                            </div>
                            {data.verificationSubmittedAt && !data.verified && (
                                <p className="text-xs text-muted-foreground mt-2">
                                    Verification submitted {formatDate(data.verificationSubmittedAt)}
                                </p>
                            )}
                            {data.verificationReason && !data.verified && (
                                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                                    Note: {data.verificationReason}
                                </p>
                            )}

                            <div className="mt-6 space-y-3 text-sm text-left border-t pt-6">
                                <div className="flex items-center gap-3">
                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                    <span>{data.email || "—"}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <MapPin className="h-4 w-4 text-muted-foreground" />
                                    <span>{data.location || "—"}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <span>Joined {formatDate(data.joinedDate)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm rounded-xl p-6">
                            <h3 className="font-semibold mb-4">Financial Overview</h3>
                            <div className="space-y-4">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground text-sm">Total Earned</span>
                                    <span className="font-medium">{formatCurrency(data.totalEarned)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground text-sm">Pending Payout</span>
                                    <span className="font-medium">{formatCurrency(data.pendingPayout)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground text-sm">Stripe Status</span>
                                    <span className="font-medium capitalize">{data.stripeStatus || "not_connected"}</span>
                                </div>
                            </div>
                        </div>

                        {/* Credentials & Submitted Documents */}
                        <div className="border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm rounded-xl p-6">
                            <div className="flex items-center justify-between gap-2 mb-4">
                                <h3 className="font-semibold flex items-center gap-2">
                                    <Award className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                                    Credentials & Documents
                                </h3>
                                <Badge variant="secondary" className="text-[11px] shrink-0">
                                    {(data.credentials?.length || 0) + (data.licenses?.length || 0)}
                                </Badge>
                            </div>

                            {(() => {
                                const allCredentials = [
                                    ...(data.credentials || []),
                                    ...(data.licenses || []).map((lic) => ({
                                        ...lic,
                                        type: lic.type || "License",
                                        title: lic.title || lic.name,
                                        organization: lic.organization || lic.issuer,
                                        credentialId: lic.credentialId || lic.licenseNumber,
                                    })),
                                ]

                                if (allCredentials.length === 0) {
                                    return (
                                        <div className="py-5 text-center bg-gray-50/30 dark:bg-white/[0.02] rounded-xl border border-dashed border-gray-200 dark:border-white/10">
                                            <p className="text-xs font-medium text-[#A3AED0]">No credentials or documents submitted yet.</p>
                                        </div>
                                    )
                                }

                                const paginatedCredentials = allCredentials.slice(
                                    (credentialsPage - 1) * CREDENTIALS_PER_PAGE,
                                    credentialsPage * CREDENTIALS_PER_PAGE
                                )

                                return (
                                    <div className="space-y-3">
                                        {paginatedCredentials.map((cred, index) => {
                                            const rawDocUrl = typeof cred.file === "string" && cred.file.trim()
                                                ? cred.file.trim()
                                                : typeof cred.url === "string" && cred.url.trim()
                                                ? cred.url.trim()
                                                : typeof cred.documentUrl === "string" && cred.documentUrl.trim()
                                                ? cred.documentUrl.trim()
                                                : null
                                            const docUrl = rawDocUrl && /^https?:\/\//i.test(rawDocUrl) ? rawDocUrl : null
                                            const isImageDoc = Boolean(docUrl && /\.(png|jpe?g|webp|gif|avif|bmp|svg)(\?|$)/i.test(docUrl))
                                            const dateRange = [
                                                cred.startDate,
                                                cred.noExpiration ? "No Expiration" : cred.endDate,
                                            ].filter(Boolean).join(" — ")

                                            return (
                                                <div
                                                    key={`${cred.title || cred.type || "cred"}-${credentialsPage}-${index}`}
                                                    className="rounded-xl border border-border/60 bg-background/60 p-3.5 space-y-2"
                                                >
                                                    <div className="flex items-start justify-between gap-2">
                                                        <p className="text-sm font-bold text-foreground leading-snug">
                                                            {cred.title || "Untitled Credential"}
                                                        </p>
                                                        {cred.type && (
                                                            <Badge variant="outline" className="text-[10px] uppercase shrink-0">
                                                                {cred.type}
                                                            </Badge>
                                                        )}
                                                    </div>

                                                    {cred.organization && (
                                                        <p className="text-xs text-muted-foreground">
                                                            {cred.organization}
                                                            {cred.location ? ` • ${cred.location}` : ""}
                                                        </p>
                                                    )}

                                                    {dateRange && (
                                                        <p className="text-[11px] text-muted-foreground">
                                                            {dateRange}
                                                        </p>
                                                    )}

                                                    {cred.credentialId && (
                                                        <p className="text-[11px] text-muted-foreground break-all">
                                                            ID: <span className="font-mono text-foreground">{cred.credentialId}</span>
                                                        </p>
                                                    )}

                                                    {docUrl ? (
                                                        <div className="pt-1 flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-2.5 py-2 border border-border/50">
                                                            <div className="flex items-center gap-2 min-w-0">
                                                                {isImageDoc ? (
                                                                    <img
                                                                        src={docUrl}
                                                                        alt={cred.fileName || cred.title || "Credential document"}
                                                                        className="h-8 w-8 rounded object-cover border border-border shrink-0"
                                                                    />
                                                                ) : (
                                                                    <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                                                                )}
                                                                <span className="text-xs font-medium truncate">
                                                                    {cred.fileName || "Document"}
                                                                </span>
                                                            </div>
                                                            <a
                                                                href={docUrl}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 whitespace-nowrap shrink-0"
                                                            >
                                                                View
                                                                <ExternalLink className="h-3 w-3" />
                                                            </a>
                                                        </div>
                                                    ) : (
                                                        <p className="text-[11px] italic text-muted-foreground">No document attached.</p>
                                                    )}
                                                </div>
                                            )
                                        })}

                                        {allCredentials.length > CREDENTIALS_PER_PAGE && (
                                            <div className="pt-2 border-t border-border/50">
                                                <Pagination
                                                    currentPage={credentialsPage}
                                                    totalItems={allCredentials.length}
                                                    itemsPerPage={CREDENTIALS_PER_PAGE}
                                                    onPageChange={setCredentialsPage}
                                                />
                                            </div>
                                        )}
                                    </div>
                                )
                            })()}
                        </div>

                        {/* Experience & Education */}
                        <div className="border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm rounded-xl p-6">
                            <h3 className="font-semibold mb-4 flex items-center gap-2">
                                <Briefcase className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                                Experience & Training
                            </h3>

                            {(() => {
                                const exp = data.experience
                                const educationList = Array.isArray(data.education) ? data.education : []
                                const isExpArray = Array.isArray(exp)
                                const expObj = !isExpArray && exp && typeof exp === "object" ? exp : null
                                const hasExpObjValues = Boolean(
                                    expObj && (
                                        String(expObj.yearsOfExperience || "").trim() ||
                                        String(expObj.cpdHours || "").trim() ||
                                        String(expObj.recentWorkshops || "").trim()
                                    )
                                )
                                const hasAny = hasExpObjValues || (isExpArray && exp.length > 0) || educationList.length > 0

                                if (!hasAny) {
                                    return (
                                        <div className="py-5 text-center bg-gray-50/30 dark:bg-white/[0.02] rounded-xl border border-dashed border-gray-200 dark:border-white/10">
                                            <p className="text-xs font-medium text-[#A3AED0]">No experience or training entries recorded.</p>
                                        </div>
                                    )
                                }

                                return (
                                    <div className="space-y-3">
                                        {hasExpObjValues && expObj && (
                                            <div className="space-y-3">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-muted-foreground">Years of Experience</span>
                                                    <span className="font-medium">{String(expObj.yearsOfExperience || "").trim() || "—"}</span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-muted-foreground">CPD / Training Hours</span>
                                                    <span className="font-medium">{String(expObj.cpdHours || "").trim() || "—"}</span>
                                                </div>
                                                {String(expObj.recentWorkshops || "").trim() && (
                                                    <div className="pt-2 border-t border-border/50">
                                                        <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1">Recent Workshops</p>
                                                        <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed">
                                                            {String(expObj.recentWorkshops)}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {isExpArray && exp.length > 0 && (
                                            <div className="space-y-2">
                                                {exp.map((entry, idx) => (
                                                    <div key={idx} className="rounded-xl border border-border/60 bg-background/60 p-3">
                                                        <p className="text-sm font-bold">{String(entry.title || entry.role || "Experience Entry")}</p>
                                                        {Boolean(entry.organization || entry.company) && (
                                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                                {String(entry.organization || entry.company)}
                                                            </p>
                                                        )}
                                                        {Boolean(entry.description) && (
                                                            <p className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap">
                                                                {String(entry.description)}
                                                            </p>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {educationList.length > 0 && (
                                            <div className="pt-2 border-t border-border/50 space-y-2">
                                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                                    <GraduationCap className="h-3.5 w-3.5" /> Education
                                                </p>
                                                {educationList.map((edu, idx) => (
                                                    <div key={idx} className="rounded-xl border border-border/60 bg-background/60 p-3">
                                                        <p className="text-xs font-semibold">{String(edu.degree || edu.title || "Education")}</p>
                                                        {Boolean(edu.institution || edu.school) && (
                                                            <p className="text-[11px] text-muted-foreground">{String(edu.institution || edu.school)}</p>
                                                        )}
                                                        {Boolean(edu.year || edu.endDate) && (
                                                            <p className="text-[11px] text-muted-foreground mt-0.5">{String(edu.year || edu.endDate)}</p>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )
                            })()}
                        </div>

                        {/* Verification History Timeline */}
                        <div className="border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm rounded-xl p-6">
                            <div className="flex items-center justify-between gap-2 mb-4">
                                <h3 className="font-semibold flex items-center gap-2">
                                    <History className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />
                                    Verification History
                                </h3>
                                <Badge variant="secondary" className="text-[11px] shrink-0">
                                    {data.verificationHistory?.length || 0}
                                </Badge>
                            </div>

                            {!data.verificationHistory || data.verificationHistory.length === 0 ? (
                                <p className="text-xs text-muted-foreground">
                                    No verification activity recorded yet.
                                </p>
                            ) : (
                                <div className="max-h-72 overflow-y-auto pr-2">
                                <ol className="relative border-l border-border/70 ml-2 space-y-4">
                                    {data.verificationHistory.map((entry, idx) => {
                                        const isApproved = entry.status === "verified" || entry.action === "approved"
                                        const isSubmitted = entry.status === "pending_review" || entry.action === "submitted"
                                        const isRejected = entry.status === "rejected" || entry.action === "rejected"

                                        const dotClass = isApproved
                                            ? "bg-emerald-500"
                                            : isSubmitted
                                              ? "bg-cyan-500"
                                              : isRejected
                                                ? "bg-red-500"
                                                : "bg-amber-500"

                                        const actionLabel = isApproved
                                            ? "Approved & Verified"
                                            : isSubmitted
                                              ? "Submitted for Review"
                                              : isRejected
                                                ? "Verification Rejected"
                                                : "Verification Revoked"

                                        const badgeClass = isApproved
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800"
                                            : isSubmitted
                                              ? "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/20 dark:text-cyan-300 dark:border-cyan-800"
                                              : isRejected
                                                ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800"
                                                : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800"

                                        return (
                                            <li key={`${entry.timestamp || "ts"}-${idx}`} className="pl-5 relative">
                                                <span
                                                    className={`absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full ring-2 ring-background ${dotClass}`}
                                                />
                                                <div className="space-y-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <Badge className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badgeClass}`}>
                                                            {actionLabel}
                                                        </Badge>
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                                                        <span className="inline-flex items-center gap-1">
                                                            <Clock className="h-3 w-3 shrink-0" />
                                                            {formatDate(entry.timestamp)}
                                                        </span>
                                                        <span>•</span>
                                                        <span>
                                                            {entry.actorRole === "healer"
                                                                ? "By Healer"
                                                                : entry.actorEmail
                                                                  ? `By ${entry.actorEmail}`
                                                                  : "By Admin"}
                                                        </span>
                                                    </div>
                                                    {entry.reason && (
                                                        <p className="text-xs text-foreground/90 bg-muted/40 rounded-md px-2.5 py-1.5 border border-border/50 mt-1">
                                                            {entry.reason}
                                                        </p>
                                                    )}
                                                </div>
                                            </li>
                                        )
                                    })}
                                </ol>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="col-span-full lg:col-span-2 space-y-6">
                        <div className="border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm rounded-xl p-6">
                            <h3 className="font-semibold mb-4 text-lg">Bio & Modalities</h3>
                            <p className="text-muted-foreground text-sm leading-relaxed mb-6 whitespace-pre-wrap">
                                {data.bio || "No healer bio is currently stored in the backend profile."}
                            </p>
                            <div className="flex flex-wrap gap-2 mb-4">
                                {data.modalities.length > 0 ? data.modalities.map((modality) => (
                                    <Badge key={modality} variant="secondary">{modality}</Badge>
                                )) : <span className="text-sm text-muted-foreground">No modalities found.</span>}
                            </div>
                            <div className="text-sm text-muted-foreground">
                                Languages: {data.languages.length > 0 ? data.languages.join(", ") : "—"}
                            </div>
                        </div>

                        <div className="border border-border/50 bg-card/60 backdrop-blur-sm shadow-sm rounded-xl p-6">
                            <div className="flex items-center justify-between gap-2 mb-4">
                                <div>
                                    <h3 className="font-semibold text-lg">Associated Bookings</h3>
                                    <p className="text-xs text-muted-foreground">
                                        Showing latest {ITEMS_PER_PAGE} per page
                                    </p>
                                </div>
                                <Badge variant="secondary" className="text-xs font-semibold">
                                    {data.recentBookings.length} {data.recentBookings.length === 1 ? "booking" : "bookings"}
                                </Badge>
                            </div>
                            <div className="space-y-3">
                                {data.recentBookings.length > 0 ? (
                                    <>
                                        {data.recentBookings
                                            .slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)
                                            .map((booking) => {
                                                const statusStyle = formatBookingStatus(booking.status)
                                                const isRetreat = booking.bookingType === "retreat"
                                                const bookingPath = isRetreat
                                                    ? `/bookings/retreats/${booking.id}`
                                                    : `/bookings/sessions/${booking.id}`

                                                return (
                                                    <Link
                                                        key={booking.id}
                                                        to={bookingPath}
                                                        className="flex items-start justify-between gap-4 border-b pb-3 border-gray-100 dark:border-white/5 last:border-0 last:pb-0 transition-all hover:bg-gray-50/70 dark:hover:bg-white/[0.03] p-2.5 rounded-lg group"
                                                    >
                                                        <div className="min-w-0 space-y-1">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <p className="text-sm font-bold text-[#1b254b] dark:text-white group-hover:text-[#4318FF] transition-colors truncate">
                                                                    {booking.title}
                                                                </p>
                                                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5">
                                                                    {isRetreat ? "Retreat" : "Session"}
                                                                </Badge>
                                                                <Badge variant="outline" className={`text-[10px] px-1.5 py-0 h-5 ${statusStyle.className}`}>
                                                                    {statusStyle.label}
                                                                </Badge>
                                                            </div>
                                                            <p className="text-xs font-medium text-[#A3AED0]">
                                                                Seeker: {booking.seekerName || booking.seekerId || "Unknown"}
                                                            </p>
                                                        </div>
                                                        <div className="text-right shrink-0">
                                                            <span className="text-sm font-black text-[#4318FF] dark:text-white block">
                                                                {formatCurrency(booking.amount)}
                                                            </span>
                                                            <span className="text-[11px] font-medium text-[#A3AED0]">
                                                                {formatDate(booking.createdAt || booking.sessionDate)}
                                                            </span>
                                                        </div>
                                                    </Link>
                                                )
                                            })}

                                        {data.recentBookings.length > ITEMS_PER_PAGE && (
                                            <div className="mt-2 pt-2 border-t border-gray-100 dark:border-white/5">
                                                <Pagination
                                                    currentPage={currentPage}
                                                    totalItems={data.recentBookings.length}
                                                    itemsPerPage={ITEMS_PER_PAGE}
                                                    onPageChange={setCurrentPage}
                                                />
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div className="py-8 text-center bg-gray-50/30 dark:bg-white/[0.02] rounded-2xl border border-dashed border-gray-100 dark:border-white/5">
                                        <p className="text-sm font-medium text-[#A3AED0]">No bookings found for this healer.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <Dialog open={suspendModalOpen} onOpenChange={(open) => !saving && setSuspendModalOpen(open)}>
                <DialogContent className="sm:max-w-[440px] rounded-[24px]">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold">
                            {data?.status === "Suspended" ? "Reactivate Healer Account" : "Suspend Healer Account"}
                        </DialogTitle>
                        <DialogDescription className="text-[#A3AED0]">
                            {data?.status === "Suspended"
                                ? `Are you sure you want to reactivate ${data?.name}'s account? They will be able to sign in again.`
                                : `Suspending ${data?.name}'s account will block them from signing in and display an account suspended notice until reactivated.`}
                        </DialogDescription>
                    </DialogHeader>
                    {data?.status !== "Suspended" && (
                        <div className="space-y-2 py-2">
                            <label htmlFor="healer-suspend-reason" className="text-sm font-medium block">
                                Reason <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                id="healer-suspend-reason"
                                required
                                value={suspendReason}
                                onChange={(e) => setSuspendReason(e.target.value)}
                                placeholder="Enter a reason for suspending this account..."
                                rows={3}
                                disabled={saving}
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-[#4318FF] dark:border-white/10 dark:bg-white/5 dark:text-white"
                            />
                            {!suspendReason.trim() && (
                                <p className="text-xs text-[#A3AED0]">
                                    A reason is required when suspending a healer account.
                                </p>
                            )}
                        </div>
                    )}
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button
                            variant="ghost"
                            onClick={() => setSuspendModalOpen(false)}
                            disabled={saving}
                            className="rounded-xl font-bold"
                        >
                            Cancel
                        </Button>
                        <Button
                            variant={data?.status === "Suspended" ? "default" : "destructive"}
                            onClick={handleSuspendConfirm}
                            disabled={saving || (data?.status !== "Suspended" && !suspendReason.trim())}
                            className="rounded-xl font-bold"
                        >
                            {saving
                                ? "Processing..."
                                : data?.status === "Suspended"
                                ? "Reactivate Account"
                                : "Suspend Account"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={deleteModalOpen} onOpenChange={(open) => !saving && setDeleteModalOpen(open)}>
                <DialogContent className="sm:max-w-[440px] rounded-[24px]">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold">
                            {data?.status === "Deleted" ? "Restore Healer Account" : "Soft Delete Healer Account"}
                        </DialogTitle>
                        <DialogDescription className="text-[#A3AED0]">
                            {data?.status === "Deleted"
                                ? `Are you sure you want to restore ${data?.name}'s account? They will be able to sign in again.`
                                : `Soft-deleting ${data?.name}'s account will block them from signing in and display an account deleted notice, while preserving their historical records.`}
                        </DialogDescription>
                    </DialogHeader>
                    {data?.status !== "Deleted" && (
                        <div className="space-y-2 py-2">
                            <label htmlFor="healer-delete-reason" className="text-sm font-medium block">
                                Reason <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                id="healer-delete-reason"
                                required
                                value={deleteReason}
                                onChange={(e) => setDeleteReason(e.target.value)}
                                placeholder="Enter a reason for deleting this account..."
                                rows={3}
                                disabled={saving}
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-[#4318FF] dark:border-white/10 dark:bg-white/5 dark:text-white"
                            />
                            {!deleteReason.trim() && (
                                <p className="text-xs text-[#A3AED0]">
                                    A reason is required when deleting a healer account.
                                </p>
                            )}
                        </div>
                    )}
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button
                            variant="ghost"
                            onClick={() => setDeleteModalOpen(false)}
                            disabled={saving}
                            className="rounded-xl font-bold"
                        >
                            Cancel
                        </Button>
                        <Button
                            variant={data?.status === "Deleted" ? "default" : "destructive"}
                            onClick={handleSoftDeleteConfirm}
                            disabled={saving || (data?.status !== "Deleted" && !deleteReason.trim())}
                            className="rounded-xl font-bold"
                        >
                            {saving
                                ? "Processing..."
                                : data?.status === "Deleted"
                                ? "Restore Account"
                                : "Delete Account"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={permanentDeleteModalOpen} onOpenChange={(open) => !saving && setPermanentDeleteModalOpen(open)}>
                <DialogContent className="sm:max-w-[460px] rounded-[24px]">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold text-red-600 dark:text-red-400 flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5" />
                            Permanently Delete Account
                        </DialogTitle>
                        <DialogDescription className="text-[#A3AED0]">
                            This action cannot be undone. All data for <strong className="text-foreground">{data?.name}</strong> will be deleted permanently.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
                            <p className="font-semibold mb-1">Warning: Permanent Data Loss</p>
                            <ul className="list-disc pl-5 space-y-1 text-xs">
                                <li>The user account, profile, and login credentials will be permanently removed.</li>
                                <li>All associated service listings and retreats will be permanently deleted.</li>
                                <li>This account cannot be restored once permanently deleted.</li>
                            </ul>
                        </div>
                        <div className="space-y-2">
                            <label htmlFor="healer-permanent-confirm" className="text-sm font-medium block">
                                Type <span className="font-mono font-bold text-red-600 dark:text-red-400">DELETE</span> to confirm permanent deletion:
                            </label>
                            <input
                                id="healer-permanent-confirm"
                                type="text"
                                value={permanentConfirmText}
                                onChange={(e) => setPermanentConfirmText(e.target.value)}
                                placeholder="DELETE"
                                disabled={saving}
                                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-red-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                            />
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button
                            variant="ghost"
                            onClick={() => setPermanentDeleteModalOpen(false)}
                            disabled={saving}
                            className="rounded-xl font-bold"
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handlePermanentDeleteConfirm}
                            disabled={saving || permanentConfirmText.trim() !== "DELETE"}
                            className="rounded-xl font-bold"
                        >
                            {saving ? "Deleting..." : "Delete Permanently"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={verifyModalOpen} onOpenChange={(open) => !saving && setVerifyModalOpen(open)}>
                <DialogContent className="sm:max-w-[440px] rounded-[24px]">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold">
                            {verifyTargetStatus === "verified"
                                ? (data?.verificationStatus === "pending_review" ? "Approve Healer Verification" : "Verify Healer Account")
                                : verifyTargetStatus === "rejected"
                                  ? "Reject Healer Verification"
                                  : "Revoke Healer Verification"}
                        </DialogTitle>
                        <DialogDescription className="text-[#A3AED0]">
                            {verifyTargetStatus === "verified"
                                ? `Approve and verify ${data?.name || "this healer"}? Their profile and active listings will become visible and bookable by seekers, and they will receive a confirmation email.`
                                : verifyTargetStatus === "rejected"
                                  ? `Reject ${data?.name || "this healer"}'s verification request? They will receive an email with your feedback so they can update their profile and resubmit.`
                                  : `Mark ${data?.name || "this healer"} as unverified? Their verified badge will be removed and their profile will be hidden from seeker searches until re-verified.`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 py-2">
                        <label htmlFor="healer-verify-reason" className="text-sm font-medium block">
                            {verifyTargetStatus === "rejected" ? (
                                <>Feedback / Reason <span className="text-red-500">*</span></>
                            ) : verifyTargetStatus === "unverified" ? (
                                <>Reason <span className="text-red-500">*</span></>
                            ) : (
                                "Reason (optional)"
                            )}
                        </label>
                        <input
                            id="healer-verify-reason"
                            type="text"
                            required={verifyTargetStatus === "rejected" || verifyTargetStatus === "unverified"}
                            value={verifyReason}
                            onChange={(e) => setVerifyReason(e.target.value)}
                            placeholder={
                                verifyTargetStatus === "verified"
                                    ? "e.g. Profile and credentials reviewed"
                                    : verifyTargetStatus === "rejected"
                                      ? "e.g. Please upload a clearer credential or add more bio details"
                                      : "e.g. Credentials expired or under review"
                            }
                            disabled={saving}
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
                        />
                        {(verifyTargetStatus === "rejected" || verifyTargetStatus === "unverified") && !verifyReason.trim() && (
                            <p className="text-xs text-[#A3AED0]">
                                A reason is required and will be emailed to the healer.
                            </p>
                        )}
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button
                            variant="ghost"
                            onClick={() => setVerifyModalOpen(false)}
                            disabled={saving}
                            className="rounded-xl font-bold"
                        >
                            Cancel
                        </Button>
                        <Button
                            variant={verifyTargetStatus === "verified" ? "default" : "destructive"}
                            onClick={handleVerificationConfirm}
                            disabled={
                                saving ||
                                ((verifyTargetStatus === "rejected" || verifyTargetStatus === "unverified") && !verifyReason.trim())
                            }
                            className="rounded-xl font-bold"
                        >
                            {saving
                                ? "Saving..."
                                : verifyTargetStatus === "verified"
                                  ? (data?.verificationStatus === "pending_review" ? "Approve & Verify" : "Verify Account")
                                  : verifyTargetStatus === "rejected"
                                    ? "Reject Verification"
                                    : "Revoke Verification"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
