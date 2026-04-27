// Supabase Edge Function: Agent execution
// Directly invokes OpenClaude CLI with skills

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface AgentRequest {
  task: string
  skill: string
  filePath?: string
  parameters?: Record<string, any>
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { task, skill, filePath, parameters }: AgentRequest = await req.json()

    // Build the command for OpenClaude CLI
    // This would run: claude -p --model minimax "task description"
    // Using NVIDIA GPU when available

    const systemPrompt = `You are a media editing assistant. Use the ${skill} skill to ${task}.`
    const fullTask = filePath
      ? `${task}\n\nFile: ${filePath}\nParameters: ${JSON.stringify(parameters || {})}`
      : task

    // Execute OpenClaude (in production, this runs via subprocess or API)
    const result = await runOpenClaude({
      task: fullTask,
      system: systemPrompt,
      model: 'minimax' // Fast model for edits
    })

    return new Response(
      JSON.stringify({
        success: true,
        output: result.output,
        skillUsed: skill,
        model: 'minimax'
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

interface OpenClaudeOptions {
  task: string
  system?: string
  model?: 'minimax' | 'glm' | 'gpt-4'
}

async function runOpenClaude(options: OpenClaudeOptions): Promise<{ output: string }> {
  // In production, this executes OpenClaude CLI:
  // const proc = Deno.run({
  //   cmd: ['claude', '-p', `--model ${options.model}`, options.task],
  //   env: { ... }
  // })

  // For now, return mock response
  return {
    output: `OpenClaude processed: ${options.task}\n\nSkill: media editing\nModel: ${options.model || 'minimax'}`
  }
}