// Supabase Edge Function: Chat endpoint
// Receives chat message, invokes OpenClaude agent, returns response

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ChatRequest {
  message: string
  sessionId?: string
  assetId?: string
  userId: string
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { message, sessionId, assetId, userId }: ChatRequest = await req.json()

    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Detect which skill to use based on message
    const skill = detectSkill(message)

    // Create new session if not provided
    let actualSessionId = sessionId
    if (!actualSessionId) {
      const { data: newSession, error } = await supabase
        .from('chat_sessions')
        .insert({ user_id: userId })
        .select()
        .single()

      if (error) throw error
      actualSessionId = newSession.id
    }

    // Save user message
    await supabase.from('chat_messages').insert({
      session_id: actualSessionId,
      role: 'user',
      content: message
    })

    // Invoke OpenClaude agent (this would call the actual CLI or API)
    const agentResponse = await executeAgent({
      task: message,
      skill,
      context: { assetId, userId }
    })

    // Save agent response
    await supabase.from('chat_messages').insert({
      session_id: actualSessionId,
      role: 'agent',
      content: agentResponse.output,
      skill_used: skill
    })

    return new Response(
      JSON.stringify({
        sessionId: actualSessionId,
        response: agentResponse.output,
        skill
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

function detectSkill(message: string): string | null {
  const lower = message.toLowerCase()

  const imageKeywords = ['resize', 'crop', 'background', 'filter', 'brightness', 'contrast', 'rotate', 'flip']
  const videoKeywords = ['trim', 'cut', 'split', 'merge', 'speed', 'slow', 'fast', 'reverse']
  const audioKeywords = ['volume', 'music', 'audio', 'sound', 'fade', 'trim']

  if (imageKeywords.some(kw => lower.includes(kw))) return 'media-edit-image'
  if (videoKeywords.some(kw => lower.includes(kw))) return 'media-edit-video'
  if (audioKeywords.some(kw => lower.includes(kw))) return 'media-edit-audio'

  return null
}

async function executeAgent(request: { task: string; skill?: string | null; context?: any }) {
  // In production, this invokes OpenClaude CLI with NVIDIA GPU
  // For now, return mock response

  return {
    success: true,
    output: `Processed your request: "${request.task}"\n\nSkill used: ${request.skill || 'general-purpose'}\n\nYour media has been edited successfully!`
  }
}