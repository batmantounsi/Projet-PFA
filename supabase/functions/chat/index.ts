import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { messages, userContext } = await req.json()
    const userId = userContext?.id

    if (!userId) throw new Error('Utilisateur non identifié.')

    // 1. NEW: Grab the user's secure Auth token directly from the request
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) throw new Error('Header Authorization manquant.')

    // Create a Supabase client that acts exactly as the logged-in user
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    )

    // 2. Fetch the user's credit status
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('ai_credits, last_credit_reset')
      .eq('id', userId)
      .single()

    if (profileError || !profile) throw new Error('Profil introuvable: ' + profileError?.message)

    // 3. Safe Date parsing (handles NULL if the user has never chatted before)
    const today = new Date().toISOString().split('T')[0]
    const lastReset = profile.last_credit_reset 
      ? new Date(profile.last_credit_reset).toISOString().split('T')[0] 
      : '1970-01-01'
    
    let currentCredits = profile.ai_credits || 0

    // If it's a new day, reset to 10!
    if (today !== lastReset) {
      currentCredits = 10
    }

    if (currentCredits <= 0) {
      throw new Error('OUT_OF_CREDITS')
    }

    // 4. NEW: Deduct 1 credit and strictly check for database errors
    const { error: updateError } = await supabaseClient
      .from('profiles')
      .update({ ai_credits: currentCredits - 1, last_credit_reset: new Date().toISOString() })
      .eq('id', userId)

    if (updateError) {
      console.error("Erreur de mise à jour DB:", updateError)
      throw new Error("Impossible de déduire les crédits de la base de données.")
    }

    // 5. NEW: Fetch Real-Time Campus Context (Radar FSM)
    const { data: recentReports } = await supabaseClient
      .from('reports')
      .select('type, title, description')
      .order('created_at', { ascending: false })
      .limit(5)

    let campusContext = "Aucun incident récent signalé."
    if (recentReports && recentReports.length > 0) {
      campusContext = recentReports.map(r => `- [${r.type}] ${r.title}: ${r.description}`).join('\n')
    }

    // 6. Call Groq AI with Campus Context
    const groqApiKey = Deno.env.get('GROQ_API_KEY')
    const systemPrompt = {
      role: 'system',
      content: `Tu es UniAssistant, l'IA officielle d'UniPlatform de la Faculté des Sciences de Monastir (FSM). Tu parles à ${userContext?.name || 'un étudiant'}. Ton ton est amical, concis et tu utilises le tutoiement. Réponds toujours en français.

Voici les derniers signalements en direct sur le campus (Radar FSM) :
${campusContext}

Règle stricte: Utilise ces informations UNIQUEMENT si l'étudiant pose une question sur l'état du campus, les profs absents, ou les problèmes matériels. Sinon, comporte-toi comme un assistant normal.`
    }

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${groqApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [systemPrompt, ...messages],
        temperature: 0.7,
      }),
    })

    const data = await response.json()
    if (!response.ok || data.error) throw new Error(`Erreur AI: ${data.error?.message}`)

    return new Response(
      JSON.stringify({ reply: data.choices[0].message.content }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error: any) {
    console.error("Edge Function Error:", error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }
})