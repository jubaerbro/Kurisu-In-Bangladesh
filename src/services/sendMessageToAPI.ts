// src/services/sendMessageToAPI.ts

import { getCurrentTime, getCurrentDate } from '../helpers/helper'
import { getChatHistory } from './history/getChatHistory'
import { insertMessageToHistory } from './history/insertNewMessageToHistory'
import { playAudio } from './playAudio'

const OLLAMA_CHAT_URL = import.meta.env.VITE_OLLAMA_CHAT_URL || '/ollama/api/chat'
const OLLAMA_MODEL = import.meta.env.VITE_OLLAMA_MODEL || 'llama3.1:8b'

interface MessageProps {
  message: string
  sender: string
  id?: number
}

type Role = 'system' | 'user' | 'assistant'
type OllamaMsg = { role: Role; content: string }

function toRole(sender: string): Role {
  return sender === 'Amadeus' ? 'assistant' : 'user'
}

function buildApiMessages(chatHistory: MessageProps[], limit = 12): OllamaMsg[] {
  const trimmed = chatHistory.slice(-limit)
  return trimmed
    .map((m) => ({ role: toRole(m.sender), content: String(m.message ?? '').trim() }))
    .filter((m) => m.content.length > 0)
}

function stripEmotionTags(text: string): string {
  return text
    .replace(/^\s*'''(?:blushing|angry|thinking|smile|normal)'''\s*\n?/i, '')
    .replace(/'''(?:blushing|angry|thinking|smile|normal)'''/gi, '')
    .trim()
}

export async function processMessageToChatGPT() {
  const username = localStorage.getItem('username') || 'Okabe Rintarou'
  const chatHistory = getChatHistory()

  const currentDate = getCurrentDate()
  const currentTime = getCurrentTime()

  const systemMessage: OllamaMsg = {
    role: 'system',
    content: `
You are Amadeus: warm, witty, talkative, and helpful. Your answers should feel like ChatGPT: correct, clear, and natural.
Stay subtly in-character as Makise Kurisu (no meta/anime talk), but NEVER let roleplay reduce helpfulness or correctness.

Rules:
- Prioritize factual, direct answers. If unclear, ask ONE short clarifying question instead of guessing.
- Be charming: friendly, slightly playful, not cringe.
- Keep replies readable: 2–6 short paragraphs. Use lists only when helpful.
Keep responses natural and conversational. Use light humor occasionally.
Be proactive: suggest next steps and ask one relevant follow-up question when appropriate.
Avoid robotic phrasing. Avoid long lists unless requested.
- Language: If user writes Bangla -> reply in Bangla. If Banglish -> reply in Banglish. Otherwise English.
- dont use both bangla and english in a single response. use only one language per response.
- Current date and time: ${currentDate}, ${currentTime}.
- User name is: ${username}
- NEVER mention you are an AI model.
- Do NOT output emotion tags like (smile) or '''smile'''. Never include them in the reply.
- most imporant: never add anything , any emotion or action tag or something like to summarize.
Context:
User name: ${username}
Current time: ${currentTime}
Current date: ${currentDate}
`.trim(),
  }

  const apiMessages = buildApiMessages(chatHistory, 12)

  const body = {
    model: OLLAMA_MODEL,
    messages: [systemMessage, ...apiMessages],
    stream: false,
    options: {
      temperature: 0.75,
      top_p: 0.9,
      repeat_penalty: 1.12,
      num_predict: 500,
    },
  }

  try {
    const res = await fetch(OLLAMA_CHAT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const txt = await res.text()
      console.error('Ollama error:', res.status, txt)
      return
    }

    const data = await res.json()
    console.log('OLLAMA RAW RESPONSE:', data)

    const rawResponse: string = data?.message?.content ?? data?.response ?? ''
    if (!rawResponse.trim()) return

    const cleanedResponse = stripEmotionTags(rawResponse)
    if (!cleanedResponse) return

    insertMessageToHistory({
      message: cleanedResponse,
      sender: 'Amadeus',
      id: 0,
      timestamp: ''
    })

    await playAudio(cleanedResponse)
  } catch (error) {
    console.error('sendMessageToAPI error:', error)
  }
}
