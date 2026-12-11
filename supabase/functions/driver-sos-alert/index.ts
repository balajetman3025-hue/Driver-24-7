// Supabase Edge Function: driver-sos-alert
// Records SOS / safety incident with last GPS coordinates and dispatches internal notification to support.
// Does NOT claim external emergency authorities are automatically dispatched unless an authorized integration is configured.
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
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { incidentType, description, assignmentId, latitude, longitude } = await req.json();

    const { data: incident, error } = await supabase
      .from('driver_emergency_incidents')
      .insert({
        driver_id: userData.user.id,
        assignment_id: assignmentId ?? null,
        incident_type: incidentType ?? 'sos',
        description: description ?? 'SOS Emergency Alert triggered from driver app',
        latitude: latitude ?? null,
        longitude: longitude ?? null,
        emergency_contact_notified: false,
        status: 'active',
      })
      .select()
      .single();

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    await supabase.from('driver_notifications').insert({
      driver_id: userData.user.id,
      category: 'sos',
      title: 'Safety Incident Logged',
      message: 'Your safety report has been recorded and routed to Zaplocal Driver Support.',
      metadata: { incident_id: incident.id },
    });

    return new Response(JSON.stringify({ incident }), {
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
