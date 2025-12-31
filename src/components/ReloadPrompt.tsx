
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useEffect } from 'react'
import { useToast } from '@/hooks/use-toast'
import { ToastAction } from "@/components/ui/toast"
import { RefreshCw } from 'lucide-react'

export function ReloadPrompt() {
    const { toast } = useToast()

    const {
        needRefresh: [needRefresh],
        updateServiceWorker,
    } = useRegisterSW({
        onRegistered(r) {
            console.log('SW Registered: ' + r)
        },
        onRegisterError(error) {
            console.log('SW registration error', error)
        },
    })

    useEffect(() => {
        if (needRefresh) {
            toast({
                title: "Update Available",
                description: "A new version of the app is available.",
                action: (
                    <ToastAction
                        altText="Update"
                        onClick={() => updateServiceWorker(true)}
                        className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                        <RefreshCw className="h-4 w-4" />
                        Update
                    </ToastAction>
                ),
                duration: Infinity
            })
        }
    }, [needRefresh, updateServiceWorker, toast])

    return null
}
