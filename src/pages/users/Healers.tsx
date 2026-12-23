import { useEffect, useMemo, useState } from "react"
import { type ColumnDef } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown, Download, MoreHorizontal, Search, X, TrendingUp, UserCheck, ShieldAlert } from "lucide-react"
import { Link, useSearchParams } from "react-router-dom"
import { DataTable } from "../../components/DataTable"
import { Badge } from "../../components/ui/badge"
import { Button } from "../../components/ui/button"
import { useToast } from "../../contexts/ToastContext"
import { exportHealersCsv } from "../../lib/userExports"
import { fetchHealers, getPendingVerificationHealersCount, type AdminHealer, type HealerVerificationStatus } from "../../lib/users"
import { StatsCard } from "../../components/StatsCard"
import { DateRangePicker } from "../../components/common"

const formatCurrency = (amount: number) => new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
}).format(amount || 0)

const formatDate = (value: string | null) => {
    if (!value) return "—"
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleDateString()
}

type HealerSortField = "name" | "tier" | "status" | "price" | "date"
type SortDirection = "asc" | "desc"

const STATUS_ORDER: Record<AdminHealer["status"], number> = {
    Active: 0,
    Pending: 1,
    Suspended: 2,
    Deleted: 3,
}

const TIER_ORDER: Record<AdminHealer["subscription"], number> = {
    Premium: 0,
    Free: 1,
}

const DEFAULT_SORT_DIR: Record<HealerSortField, SortDirection> = {
    name: "asc",
    tier: "asc",
    status: "asc",
    price: "desc",
    date: "desc",
}

const VALID_VERIFICATION_FILTERS: HealerVerificationStatus[] = [
    "unverified",
    "pending_review",
    "verified",
    "rejected",
]

const parseVerificationFilterParam = (val: string | null): "" | HealerVerificationStatus => {
    const normalized = String(val || "").toLowerCase().trim() as HealerVerificationStatus
    return VALID_VERIFICATION_FILTERS.includes(normalized) ? normalized : ""
}

export function Healers() {
    const [searchParams, setSearchParams] = useSearchParams()
    const [data, setData] = useState<AdminHealer[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [search, setSearch] = useState("")
    const [statusFilter, setStatusFilter] = useState<"" | "Active" | "Suspended" | "Pending" | "Deleted">("")
    const [subscriptionFilter, setSubscriptionFilter] = useState<"" | "Free" | "Premium">("")
    const [verificationFilter, setVerificationFilter] = useState<"" | HealerVerificationStatus>(() =>
        parseVerificationFilterParam(searchParams.get("verificationStatus"))
    )

    useEffect(() => {
        const paramFilter = parseVerificationFilterParam(searchParams.get("verificationStatus"))
        setVerificationFilter((prev) => (prev === paramFilter ? prev : paramFilter))
    }, [searchParams])

    const handleVerificationFilterChange = (next: "" | HealerVerificationStatus) => {
        setVerificationFilter(next)
        const nextParams = new URLSearchParams(searchParams)
        if (next) {
            nextParams.set("verificationStatus", next)
        } else {
            nextParams.delete("verificationStatus")
        }
        setSearchParams(nextParams, { replace: true })
    }
    const [minPrice, setMinPrice] = useState("")
    const [maxPrice, setMaxPrice] = useState("")
    const [sortBy, setSortBy] = useState<HealerSortField>("name")
    const [sortDir, setSortDir] = useState<SortDirection>("asc")
    
    // Date Range Filters
    const [dateRange, setDateRange] = useState("All")
    const [customStartDate, setCustomStartDate] = useState("")
    const [customEndDate, setCustomEndDate] = useState("")
    
    // Summary Metrics
    const [totalCount, setTotalCount] = useState(0)
    const [newSignups, setNewSignups] = useState(0)
    const [pendingVerificationCount, setPendingVerificationCount] = useState(0)

    useEffect(() => {
        let mounted = true
        getPendingVerificationHealersCount().then((count) => {
            if (mounted) setPendingVerificationCount(count)
        })
        return () => { mounted = false }
    }, [data])
    
    const { showToast } = useToast()

    useEffect(() => {
        let mounted = true

        const timeout = setTimeout(() => {
            const load = async () => {
                try {
                    setLoading(true)
                    setError(null)
                    const response = await fetchHealers({
                        q: search,
                        status: statusFilter,
                        subscription: subscriptionFilter,
                        verificationStatus: verificationFilter,
                        startDate: customStartDate,
                        endDate: customEndDate,
                        minPrice,
                        maxPrice,
                    })
                    if (!mounted) return
                    setData(response.results)
                    setTotalCount(response.totalCountInRange)
                    setNewSignups(response.newSignupsInRange)
                } catch (err: any) {
                    console.error("Failed to load healers:", err)
                    if (!mounted) return
                    setError(err?.response?.data?.error || err?.message || "Failed to load healers")
                } finally {
                    if (mounted) setLoading(false)
                }
            }

            load()
        }, 250)

        return () => {
            mounted = false
            clearTimeout(timeout)
        }
    }, [search, statusFilter, subscriptionFilter, verificationFilter, customStartDate, customEndDate, minPrice, maxPrice])

    const handleSortFieldChange = (field: HealerSortField) => {
        setSortBy(field)
        setSortDir(DEFAULT_SORT_DIR[field])
    }

    const handleHeaderSort = (field: HealerSortField) => {
        if (sortBy === field) {
            setSortDir((prev) => (prev === "asc" ? "desc" : "asc"))
        } else {
            setSortBy(field)
            setSortDir(DEFAULT_SORT_DIR[field])
        }
    }

    const renderSortIcon = (field: HealerSortField) => {
        if (sortBy !== field) return <ArrowUpDown className="h-3 w-3 opacity-50" />
        return sortDir === "asc" ? <ArrowUp className="h-3 w-3 text-[#4318FF]" /> : <ArrowDown className="h-3 w-3 text-[#4318FF]" />
    }

    const sortedData = useMemo(() => {
        const direction = sortDir === "asc" ? 1 : -1
        return [...data].sort((a, b) => {
            let cmp = 0
            switch (sortBy) {
                case "name":
                    cmp = (a.name || "").localeCompare(b.name || "", undefined, { sensitivity: "base" })
                    break
                case "tier":
                    cmp = (TIER_ORDER[a.subscription] ?? 99) - (TIER_ORDER[b.subscription] ?? 99)
                    break
                case "status":
                    cmp = (STATUS_ORDER[a.status] ?? 99) - (STATUS_ORDER[b.status] ?? 99)
                    break
                case "price":
                    cmp = (a.totalEarned || 0) - (b.totalEarned || 0)
                    break
                case "date": {
                    const aTime = a.joinedDate ? new Date(a.joinedDate).getTime() : NaN
                    const bTime = b.joinedDate ? new Date(b.joinedDate).getTime() : NaN
                    const aValid = !Number.isNaN(aTime)
                    const bValid = !Number.isNaN(bTime)
                    if (!aValid && !bValid) cmp = 0
                    else if (!aValid) return 1
                    else if (!bValid) return -1
                    else cmp = aTime - bTime
                    break
                }
            }
            if (cmp !== 0) return cmp * direction
            return (a.name || "").localeCompare(b.name || "", undefined, { sensitivity: "base" })
        })
    }, [data, sortBy, sortDir])

    const columns = useMemo<ColumnDef<AdminHealer>[]>(() => [
        {
            accessorKey: "name",
            header: () => (
                <button
                    type="button"
                    onClick={() => handleHeaderSort("name")}
                    className="inline-flex items-center gap-1 uppercase hover:text-[#1b254b] dark:hover:text-white transition-colors"
                >
                    Name {renderSortIcon("name")}
                </button>
            ),
            cell: ({ row }) => {
                const healer = row.original
                return (
                    <Link to={`/users/healers/${healer.id}`} className="font-medium text-primary hover:underline">
                        {healer.name}
                    </Link>
                )
            },
        },
        {
            accessorKey: "email",
            header: "Email",
            cell: ({ row }) => row.original.email || "—",
        },
        {
            accessorKey: "subscription",
            header: () => (
                <button
                    type="button"
                    onClick={() => handleHeaderSort("tier")}
                    className="inline-flex items-center gap-1 uppercase hover:text-[#1b254b] dark:hover:text-white transition-colors"
                >
                    Tier {renderSortIcon("tier")}
                </button>
            ),
            cell: ({ row }) => {
                const type = row.original.subscription
                return (
                    <Badge variant={type === "Premium" ? "default" : "secondary"}>
                        {type} {type === "Premium" && "🏅"}
                    </Badge>
                )
            },
        },
        {
            accessorKey: "status",
            header: () => (
                <button
                    type="button"
                    onClick={() => handleHeaderSort("status")}
                    className="inline-flex items-center gap-1 uppercase hover:text-[#1b254b] dark:hover:text-white transition-colors"
                >
                    Status {renderSortIcon("status")}
                </button>
            ),
            cell: ({ row }) => {
                const status = row.original.status
                const baseClass = "font-bold uppercase text-[10px] px-2 py-0.5 rounded-full"
                
                if (status === "Active") {
                    return <Badge className={`${baseClass} bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800`}>Active</Badge>
                }
                if (status === "Suspended") {
                    return <Badge className={`${baseClass} bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800`}>Suspended</Badge>
                }
                if (status === "Deleted") {
                    return <Badge className={`${baseClass} bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700`}>Deleted</Badge>
                }
                if (status === "Pending") {
                    return <Badge className={`${baseClass} bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800`}>Pending</Badge>
                }
                
                return <Badge variant="outline" className={baseClass}>{status}</Badge>
            },
        },
        {
            id: "verification",
            header: "Verification",
            cell: ({ row }) => {
                const vStatus = row.original.verificationStatus || (row.original.verified ? "verified" : "unverified")
                const baseClass = "font-bold uppercase text-[10px] px-2.5 py-0.5 rounded-full border shadow-none"
                if (vStatus === "verified") {
                    return <Badge className={`${baseClass} bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800`}>Verified</Badge>
                }
                if (vStatus === "pending_review") {
                    return <Badge className={`${baseClass} bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/20 dark:text-cyan-300 dark:border-cyan-800`}>Pending Review</Badge>
                }
                if (vStatus === "rejected") {
                    return <Badge className={`${baseClass} bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800`}>Rejected</Badge>
                }
                return <Badge className={`${baseClass} bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800`}>Unverified</Badge>
            },
        },
        {
            accessorKey: "totalEarned",
            header: () => (
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={() => handleHeaderSort("price")}
                        className="inline-flex items-center gap-1 uppercase hover:text-[#1b254b] dark:hover:text-white transition-colors"
                    >
                        Total Earned {renderSortIcon("price")}
                    </button>
                </div>
            ),
            cell: ({ row }) => <div className="text-right font-medium">{formatCurrency(row.original.totalEarned)}</div>,
        },
        {
            accessorKey: "joinedDate",
            header: () => (
                <button
                    type="button"
                    onClick={() => handleHeaderSort("date")}
                    className="inline-flex items-center gap-1 uppercase hover:text-[#1b254b] dark:hover:text-white transition-colors"
                >
                    Joined Date {renderSortIcon("date")}
                </button>
            ),
            cell: ({ row }) => formatDate(row.original.joinedDate),
        },
        {
            id: "actions",
            cell: ({ row }) => (
                <Button variant="ghost" className="h-8 w-8 p-0" asChild>
                    <Link to={`/users/healers/${row.original.id}`}>
                        <span className="sr-only">Open healer details</span>
                        <MoreHorizontal className="h-4 w-4" />
                    </Link>
                </Button>
            ),
        },
    ], [sortBy, sortDir])

    const clearFilters = () => {
        setSearch("")
        setStatusFilter("")
        setSubscriptionFilter("")
        setVerificationFilter("")
        setMinPrice("")
        setMaxPrice("")
        setDateRange("All")
        setCustomStartDate("")
        setCustomEndDate("")
        setSortBy("name")
        setSortDir("asc")
    }

    const canClear = search || statusFilter || subscriptionFilter || verificationFilter || minPrice || maxPrice || dateRange !== "All" || customStartDate || customEndDate || sortBy !== "name" || sortDir !== "asc"

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-extrabold tracking-tight text-[#1b254b] dark:text-white">Healers Management</h2>
                    <p className="text-[#A3AED0] text-sm mt-1 font-medium">
                        View and manage all registered healers on the platform.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        className="rounded-full"
                        onClick={() => {
                            exportHealersCsv(sortedData)
                            showToast("Healers CSV exported.", "success")
                        }}
                        disabled={loading || data.length === 0}
                    >
                        <Download className="h-4 w-4" />
                        Export CSV
                    </Button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid gap-5 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                <StatsCard
                    title="Total Healers (Filtered)"
                    value={totalCount.toString()}
                    description="Matches filters and search in range"
                    icon={<UserCheck className="h-6 w-6 text-[#4318FF]" />}
                />
                <StatsCard
                    title="New Signups (In Range)"
                    value={newSignups.toString()}
                    description="Registrations in date range"
                    icon={<TrendingUp className="h-6 w-6 text-emerald-500" />}
                />
            </div>

            {pendingVerificationCount > 0 && verificationFilter !== "pending_review" && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 dark:border-amber-700/60 dark:bg-amber-950/30 px-5 py-3.5 shadow-sm">
                    <div className="flex items-center gap-3">
                        <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <p className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                            {pendingVerificationCount} healer account{pendingVerificationCount === 1 ? "" : "s"} pending verification review.
                        </p>
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        onClick={() => handleVerificationFilterChange("pending_review")}
                        className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl shrink-0"
                    >
                        Review Pending ({pendingVerificationCount})
                    </Button>
                </div>
            )}

            <div className="bg-white dark:bg-[#111C44] rounded-[24px] p-4 shadow-[0_10px_30px_0_rgba(11,20,55,0.06)] dark:shadow-none border border-transparent dark:border-white/5">
                <div className="flex flex-wrap gap-3 items-center">
                    <div className="relative flex-1 min-w-[220px]">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A3AED0]" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by name, email, or ID"
                            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none transition focus:border-[#4318FF] dark:border-white/10 dark:bg-white/5 dark:text-white"
                        />
                    </div>

                    <DateRangePicker
                        dateRange={dateRange}
                        setDateRange={setDateRange}
                        customStartDate={customStartDate}
                        setCustomStartDate={setCustomStartDate}
                        customEndDate={customEndDate}
                        setCustomEndDate={setCustomEndDate}
                        options={['All']}
                    />

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                        className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-[#4318FF] dark:border-white/10 dark:bg-white/5 dark:text-white"
                    >
                        <option value="">All statuses</option>
                        <option value="Active">Active</option>
                        <option value="Suspended">Suspended</option>
                        <option value="Pending">Pending</option>
                        <option value="Deleted">Deleted</option>
                    </select>

                    <select
                        value={subscriptionFilter}
                        onChange={(e) => setSubscriptionFilter(e.target.value as typeof subscriptionFilter)}
                        className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-[#4318FF] dark:border-white/10 dark:bg-white/5 dark:text-white"
                    >
                        <option value="">All tiers</option>
                        <option value="Free">Free</option>
                        <option value="Premium">Premium</option>
                    </select>

                    <select
                        aria-label="Filter by verification status"
                        value={verificationFilter}
                        onChange={(e) => handleVerificationFilterChange(e.target.value as "" | HealerVerificationStatus)}
                        className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-[#4318FF] dark:border-white/10 dark:bg-white/5 dark:text-white"
                    >
                        <option value="">All verification</option>
                        <option value="pending_review">Pending Review</option>
                        <option value="verified">Verified</option>
                        <option value="unverified">Unverified</option>
                        <option value="rejected">Rejected</option>
                    </select>

                    <div className="flex items-center gap-1.5">
                        <input
                            type="number"
                            min="0"
                            step="any"
                            aria-label="Minimum earned amount"
                            value={minPrice}
                            onChange={(e) => setMinPrice(e.target.value)}
                            placeholder="Min $"
                            className="h-11 w-24 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-[#4318FF] dark:border-white/10 dark:bg-white/5 dark:text-white"
                        />
                        <span className="text-xs text-[#A3AED0]">–</span>
                        <input
                            type="number"
                            min="0"
                            step="any"
                            aria-label="Maximum earned amount"
                            value={maxPrice}
                            onChange={(e) => setMaxPrice(e.target.value)}
                            placeholder="Max $"
                            className="h-11 w-24 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-[#4318FF] dark:border-white/10 dark:bg-white/5 dark:text-white"
                        />
                    </div>

                    <div className="flex items-center gap-1.5">
                        <select
                            aria-label="Sort healers by"
                            value={sortBy}
                            onChange={(e) => handleSortFieldChange(e.target.value as HealerSortField)}
                            className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-[#4318FF] dark:border-white/10 dark:bg-white/5 dark:text-white"
                        >
                            <option value="name">Sort by: Name</option>
                            <option value="tier">Sort by: Tier</option>
                            <option value="status">Sort by: Active Status</option>
                            <option value="price">Sort by: Price (Earned)</option>
                            <option value="date">Sort by: Date</option>
                        </select>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-11 w-11 rounded-xl shrink-0"
                            onClick={() => setSortDir((prev) => (prev === "asc" ? "desc" : "asc"))}
                            title={sortDir === "asc" ? "Ascending order (click to reverse)" : "Descending order (click to reverse)"}
                            aria-label="Toggle sort direction"
                        >
                            {sortDir === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
                        </Button>
                    </div>

                    <Button type="button" variant="ghost" onClick={clearFilters} disabled={!canClear}>
                        <X className="h-4 w-4" />
                        Clear
                    </Button>
                </div>
            </div>

            {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
                    {error}
                </div>
            )}

            <div className="bg-white dark:bg-[#111C44] rounded-[24px] p-6 shadow-[0_10px_30px_0_rgba(11,20,55,0.06)] dark:shadow-none border border-transparent dark:border-white/5">
                {loading ? (
                    <div className="py-16 text-center text-sm text-[#A3AED0]">Loading healers...</div>
                ) : data.length === 0 ? (
                    <div className="py-16 text-center text-sm text-[#A3AED0] font-medium">
                        No signups in this range
                    </div>
                ) : (
                    <DataTable columns={columns} data={sortedData} />
                )}
            </div>
        </div>
    )
}
