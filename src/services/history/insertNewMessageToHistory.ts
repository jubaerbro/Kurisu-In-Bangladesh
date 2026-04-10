import { getCurrentDate, getCurrentTime } from '../../helpers/helper'
import { getChatHistory } from './getChatHistory'

interface NewMessageProps {
  message: string
  sender: string
  id: number
  timestamp: string
}

export function insertMessageToHistory(newMessage: NewMessageProps) {
  const history = getChatHistory() || []

  const currentDate = getCurrentDate()
  const currentTime = getCurrentTime()

  const safeMessage: NewMessageProps = {
    id: history.length > 0 ? history[history.length - 1].id! + 1 : 1,
    message: String(newMessage.message ?? '').trim(),
    sender: newMessage.sender,
    timestamp: `${currentDate} ${currentTime}`,
  }

  if (!safeMessage.message) return history

  history.push(safeMessage)

  try {
    localStorage.setItem('chatHistory', JSON.stringify(history))
  } catch (e) {
    console.error('Failed to save chat history:', e)
  }

  return history
}
