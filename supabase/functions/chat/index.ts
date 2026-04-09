// Define CORS headers so your React app is allowed to talk to this function
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Use the modern built-in Deno.serve (no imports required!)
Deno.serve(async (req: Request) => {
  // 1. Handle the CORS Preflight request immediately
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { messages, userContext } = await req.json()
    
    const groqApiKey = Deno.env.get('GROQ_API_KEY')
    if (!groqApiKey) {
      throw new Error('GROQ_API_KEY is not configured in Supabase secrets.')
    }

    const systemPrompt = {
      role: 'system',
      content: `Tu es UniAssistant, l'IA officielle d'UniPlatform (Faculté des Sciences de Monastir). 
      Tu parles actuellement à ${userContext?.name || 'un étudiant'}${userContext?.filiere ? ` qui étudie en ${userContext.filiere}` : ''}. 
      Ton ton est amical, utile, concis et tu utilises le tutoiement. Réponds toujours en français.`
    }

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [systemPrompt, ...messages],
        temperature: 0.7,
      }),
    })

    const data = await response.json()

    if (!response.ok || data.error) {
      console.error("Groq Error Data:", data);
      throw new Error(`Erreur Groq: ${data.error?.message || 'Erreur inconnue'}`);
    }

    // 2. Return the success response WITH CORS headers
    return new Response(
      JSON.stringify({ reply: data.choices[0].message.content }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error: any) {
    // 3. Even if it fails, return the error WITH CORS headers so React can read it
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }
})