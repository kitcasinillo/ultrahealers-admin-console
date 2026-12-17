import { useEffect, useState } from "react"
import { DataTable } from "@/components/DataTable"
import { type ColumnDef } from "@tanstack/react-table"
import { Button } from "@/components/ui/button"
import { Download, MailOpen } from "lucide-react"
import toast from "react-hot-toast"
import { SubNav } from "../components/SubNav"
import { ConfirmModal } from "@/components/ui/ConfirmModal"
import { getUnsubscribes, resubscribeUser, type UnsubscribedUser } from "@/api/campaigns"

export type { UnsubscribedUser }

export function UnsubscribeList() {
    const [data, setData] = useState<UnsubscribedUser[]>([])
    const [loading, setLoading] = useState(true)
    const [isResubscribeModalOpen, setIsResubscribeModalOpen] = useState(false)
    const [selectedUser, setSelectedUser] = useState<UnsubscribedUser | null>(null)

    useEffect(() => {
        let mounted = true
        setLoading(true)
        getUnsubscribes()
            .then((res) => {
                if (!mounted) return
                setData(res.data.unsubscribes || [])
            })
            .catch(() => {
                if (mounted) toast.error("Failed to load unsubscribed users")
            })
            .finally(() => {
                if (mounted) setLoading(false)
            })
        return () => {
            mounted = false
        }
    }, [])

    const handleResubscribeClick = (user: UnsubscribedUser) => {
        setSelectedUser(user)
        setIsResubscribeModalOpen(true)
    }

    const handleResubscribeConfirm = async () => {
        if (!selectedUser) return
        try {
            await resubscribeUser(selectedUser.id)
            setData((prev) => prev.filter((u) => u.id !== selectedUser.id))
            toast.success(`${selectedUser.email} has been re-subscribed`)
        } catch {
            toast.error("Failed to re-subscribe user")
        } finally {
            setIsResubscribeModalOpen(false)
            setSelectedUser(null)
        }
    }

    const handleBulkExport = () => {
        const escapeCsv = (val: string | null | undefined) => {
            const raw = String(val ?? "")
            const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
            return `"${safe.replace(/"/g, '""')}"`
        }
        const rows = [
            "Name,Email,Date,Source Campaign",
            ...data.map(u => [escapeCsv(u.name), escapeCsv(u.email), escapeCsv(u.date), escapeCsv(u.sourceCampaign)].join(","))
        ]
        const blob = new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8;" })
        const url = URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.setAttribute("href", url)
        link.setAttribute("download", "unsubscribes.csv")
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
        toast.success("Export started")
    }

    const columns: ColumnDef<UnsubscribedUser>[] = [
        {
            accessorKey: "email",
            header: "Email",
            cell: ({ row }) => (
                <div className="flex flex-col">
                    <span className="font-bold text-[#1b254b] dark:text-white">{row.original.email}</span>
                </div>
            )
        },
        {
            accessorKey: "name",
            header: "Name",
            cell: ({ row }) => <span className="text-[#A3AED0]">{row.original.name}</span>
        },
        {
            accessorKey: "date",
            header: "Date Unsubscribed",
            cell: ({ row }) => (
                <span className="text-[#A3AED0]">{new Date(row.original.date).toLocaleDateString()}</span>
            )
        },
        {
            accessorKey: "sourceCampaign",
            header: "Source Campaign",
            cell: ({ row }) => (
                <span className="text-[#A3AED0]">{row.original.sourceCampaign}</span>
            )
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => {
                return (
                    <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleResubscribeClick(row.original)}
                        className="text-[#4318FF] hover:text-[#3311CC] hover:bg-[#F4F7FE] dark:hover:bg-white/5 disabled:opacity-50"
                    >
                        <MailOpen className="w-4 h-4 mr-2" />
                        Re-subscribe
                    </Button>
                )
            }
        }
    ]

    return (
        <div className="space-y-6">
            <SubNav />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-extrabold tracking-tight text-[#1b254b] dark:text-white">Unsubscribes</h2>
                    <p className="text-[#A3AED0] text-sm mt-1 font-medium">
                        Manage users who have opted out of email campaigns.
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button 
                        onClick={handleBulkExport}
                        className="bg-white dark:bg-[#111C44] text-[#1b254b] dark:text-white hover:bg-gray-50 dark:hover:bg-white/5 border border-gray-200 dark:border-white/10 rounded-full px-6 py-5 font-bold transition-all shadow-sm"
                    >
                        <Download className="mr-2 h-5 w-5 text-[#A3AED0]" />
                        Export CSV
                    </Button>
                </div>
            </div>

            <div className="bg-white dark:bg-[#111C44] rounded-[24px] shadow-[0_10px_30px_0_rgba(11,20,55,0.06)] dark:shadow-none border border-transparent dark:border-white/5 p-6">
                {loading ? (
                    <div className="py-16 text-center text-sm text-[#A3AED0]">Loading unsubscribed users...</div>
                ) : (
                    <DataTable columns={columns} data={data} />
                )}
            </div>

            <ConfirmModal 
                isOpen={isResubscribeModalOpen}
                onClose={() => setIsResubscribeModalOpen(false)}
                onConfirm={handleResubscribeConfirm}
                title="Confirm Re-subscription"
                description={`Are you sure you want to re-subscribe ${selectedUser?.email}? They will start receiving marketing emails again.`}
                confirmText="Re-subscribe"
                variant="primary"
            />
        </div>
    )
}
