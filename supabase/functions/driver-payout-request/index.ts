// Supabase Edge Function: driver-payout-request
// Server-side balance computation & withdrawal request creation.
// Never trusts frontend-supplied balance or payout amounts without server verification.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const driverId = userData.user.id;
    const { amount, payoutMethod } = await req.json();

    if (typeof amount !== 'number' || amount <= 0 || !['bank_transfer', 'upi'].includes(payoutMethod)) {
      return new Response(JSON.stringify({ error: 'Invalid payout amount or method' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: profile } = await adminClient
      .from('driver_profiles')
      .select('account_status, bank_account_last4, upi_id')
      .eq('id', driverId)
      .single();

    if (!profile || profile.account_status !== 'Approved') {
      return new Response(JSON.stringify({ error: 'Driver profile is not approved for payouts' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Recompute settled payable balance strictly on server
    const { data: earnings } = await adminClient
      .from('driver_earnings')
      .select('total_amount')
      .eq('driver_id', driverId)
      .eq('earning_status', 'settled');

    const { data: payouts } = await adminClient
      .from('driver_payouts')
      .select('amount, payout_status')
      .eq('driver_id', driverId)
      .in('payout_status', ['requested', 'processing', 'paid']);

    const totalEarned = (earnings ?? []).reduce((sum, r) => sum + Number(r.total_amount || 0), 0);
    const totalClaimed = (payouts ?? []).reduce((sum, r) => sum + Number(r.amount || 0), 0);
    const availableBalance = Math.max(0, totalEarned - totalClaimed);

    if (amount > availableBalance) {
      return new Response(JSON.stringify({ error: `Insufficient settled balance. Available: ${availableBalance.toFixed(2)}` }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const destinationSummary = payoutMethod === 'upi'
      ? (profile.upi_id || 'UPI not configured')
      : (`Bank ****${profile.bank_account_last4 || '0000'}`);

    // Note: Real payout execution requires configuring a verified payout gateway webhook.
    // Until processed by the configured gateway, status remains 'requested' with no fabricated transaction_id.
    const { data: payout, error: insertErr } = await adminClient
      .from('driver_payouts')
      .insert({
        driver_id: driverId,
        amount,
        payout_method: payoutMethod,
        destination_summary: destinationSummary,
        payout_status: 'requested',
      })
      .select()
      .single();

    if (insertErr) {
      return new Response(JSON.stringify({ error: insertErr.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ payout, availableBalance: availableBalance - amount }), {
      status: 201,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Internal error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
