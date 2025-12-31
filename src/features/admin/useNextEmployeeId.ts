
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export function useNextEmployeeId(branchCode: string | undefined) {
    return useQuery({
        queryKey: ['nextEmployeeId', branchCode],
        queryFn: async () => {
            if (!branchCode) return null;

            // Fetch all profiles with this branch code in their display ID
            // Optimally we would store a counter in branches table, but for this requirement:
            // "Auto-ID Logic: When Admin selects "Tamkeen" branch (Code: TMKN), the system automatically suggests the next ID: TMKN005."

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { data, error } = await supabase
                .from('profiles')
                .select('employee_id_display')
                .ilike('employee_id_display', `${branchCode}%`)
                .order('employee_id_display', { ascending: false })
                .limit(1) as any;

            if (error) {
                console.error("Error fetching max ID", error);
                return `${branchCode}001`; // Fallback
            }

            if (!data || data.length === 0) {
                return `${branchCode}001`;
            }

            const lastId = data[0].employee_id_display;
            if (!lastId) return `${branchCode}001`;

            // Extract number part
            const numPart = lastId.replace(branchCode, '');
            const nextNum = parseInt(numPart) + 1;

            if (isNaN(nextNum)) return `${branchCode}001`;

            return `${branchCode}${nextNum.toString().padStart(3, '0')}`;
        },
        enabled: !!branchCode && branchCode.length === 4
    });
}
