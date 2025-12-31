import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
    // Handle CORS preflight requests
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const supabaseClient = createClient(
            // Supabase API URL - Env var automatically populated by Supabase
            Deno.env.get('SUPABASE_URL') ?? '',
            // Supabase Service Role Key - Env var automatically populated by Supabase
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        )

        // Get the request body (email, password, etc)
        const { email, password, full_name, branch_id, role } = await req.json()

        if (!email || !password) {
            throw new Error('Email and password are required')
        }

        // 1. Create the Auth User
        const { data: userData, error: createError } = await supabaseClient.auth.admin.createUser({
            email,
            password,
            email_confirm: true, // Auto-confirm email
            user_metadata: { full_name } // This will trigger our existing handle_new_user trigger
        })

        if (createError) throw createError

        // 2. Update the Profile with Role and Branch (since the trigger defaults to 'client' and no branch)
        // We wait 1 second to ensure trigger finished (simple way), or just UPSERT directly.
        // Better to just UPSERT directly to overwrite whatever the trigger did.
        if (userData.user) {
            const { error: profileError } = await supabaseClient
                .from('profiles')
                .update({
                    role: role || 'employee',
                    branch_id: branch_id,
                    full_name: full_name // Ensure name is sync'd
                })
                .eq('id', userData.user.id)

            if (profileError) throw profileError
        }

        return new Response(
            JSON.stringify(userData),
            {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 200,
            },
        )

    } catch (error) {
        return new Response(
            JSON.stringify({ error: error.message }),
            {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 400,
            },
        )
    }
})
