import { useEffect, useState, type ReactNode } from "react"
import { 
    Dialog, 
    DialogContent, 
    DialogDescription, 
    DialogFooter, 
    DialogHeader, 
    DialogTitle 
} from "./ui/dialog"
import { Button } from "./ui/button"

interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmText?: string;
    cancelText?: string;
    variant?: "default" | "destructive";
    isLoading?: boolean;
    confirmDisabled?: boolean;
    requiredConfirmText?: string;
    children?: ReactNode;
}

export function ConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    description,
    confirmText = "Confirm",
    cancelText = "Cancel",
    variant = "destructive",
    isLoading = false,
    confirmDisabled = false,
    requiredConfirmText,
    children,
}: ConfirmModalProps) {
    const [typedConfirm, setTypedConfirm] = useState("")

    useEffect(() => {
        if (!isOpen) {
            setTypedConfirm("")
        }
    }, [isOpen])

    const isConfirmBlocked = Boolean(confirmDisabled || (requiredConfirmText && typedConfirm.trim() !== requiredConfirmText))

    return (
        <Dialog open={isOpen} onOpenChange={(open: boolean) => !open && onClose()}>
            <DialogContent className="sm:max-w-[425px] rounded-[24px]">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold">{title}</DialogTitle>
                    <DialogDescription className="text-[#A3AED0]">
                        {description}
                    </DialogDescription>
                </DialogHeader>
                {children && <div className="py-2">{children}</div>}
                {requiredConfirmText && (
                    <div className="space-y-1.5 py-1">
                        <label htmlFor="confirm-modal-required-input" className="text-xs font-medium text-muted-foreground">
                            Type <span className="font-mono font-bold text-red-600 dark:text-red-400">{requiredConfirmText}</span> to confirm
                        </label>
                        <input
                            id="confirm-modal-required-input"
                            type="text"
                            value={typedConfirm}
                            onChange={(e) => setTypedConfirm(e.target.value)}
                            placeholder={requiredConfirmText}
                            autoComplete="off"
                            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-background px-3 py-2 text-sm outline-none focus:border-red-500"
                        />
                    </div>
                )}
                <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="ghost" onClick={onClose} disabled={isLoading} className="rounded-xl font-bold">
                        {cancelText}
                    </Button>
                    <Button 
                        variant={variant} 
                        onClick={onConfirm} 
                        disabled={isLoading || isConfirmBlocked} 
                        className="rounded-xl font-bold"
                    >
                        {isLoading ? "Processing..." : confirmText}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
