import { useState, KeyboardEvent, useEffect } from 'react'
import styles from './styles/App.module.css'
import { motion } from 'framer-motion'
import { listenBanglaOnce } from './services/browserSTT'

import { AiOutlineClose } from 'react-icons/ai'
import { BsFillSendFill } from 'react-icons/bs'
import { IoIosSearch } from 'react-icons/io'

import { TopBar } from './components/topBar/TopBar'
import { MacOsTopBar } from './components/macOsTopbar/MacOsTopBar'
import { SideBar } from './components/sidebar/SideBar'

import { getLastKurisuMessage } from './services/history/getLastKurisuMessage'
import { insertMessageToHistory } from './services/history/insertNewMessageToHistory'
import { processMessageToChatGPT } from './services/sendMessageToAPI'
import { getChatHistory } from './services/history/getChatHistory'

import Modal from 'react-modal'
import { FiMessageCircle } from 'react-icons/fi'

// --- CHANGE 1: Import the correct Live2DView component ---
// Ensure this path matches where you saved Live2DView.tsx.
// If it is in the same folder as App.tsx, keep it as './Live2DView'
import Live2DView from './components/live2d/Live2DView' 

export const App = () => {
  const [currentKirisuMessage, setCurrentKirisuMessage] = useState('')
  const [typingMessage, setTypingMessage] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [modalIsOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState(getChatHistory())
  const [isListening, setIsListening] = useState(false)

  useEffect(() => {
    setMessages(getChatHistory())
    setCurrentKirisuMessage(getLastKurisuMessage())
  }, [])

  async function sendAndRespond(forcedText?: string) {
    const textToSend = (forcedText ?? typingMessage).trim()
    if (!textToSend) return

    setIsOpen(false)

    insertMessageToHistory({
      sender: 'User',
      message: textToSend,
      id: 0,
      timestamp: ''
    })

    setTypingMessage('')
    setMessages(getChatHistory())

    setIsThinking(true)
    setCurrentKirisuMessage('Thinking...')

    await processMessageToChatGPT()

    setIsThinking(false)
    setMessages(getChatHistory())
    setCurrentKirisuMessage(getLastKurisuMessage())
  }

  async function voiceSend() {
    try {
      setIsListening(true)
      const spoken = await listenBanglaOnce()
      await sendAndRespond(spoken)
    } catch (e) {
      console.error(e)
      alert((e as Error).message)
    } finally {
      setIsListening(false)
    }
  }

  async function applyEffects(e: KeyboardEvent<HTMLInputElement>): Promise<void> {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      await sendAndRespond()
      return
    }

    if (e.key === 'Escape') {
      setIsOpen(false)
      return
    }
  }

  return (
    <div className={styles.appContainer}>
      <MacOsTopBar />

      <motion.div
        drag
        dragConstraints={{ left: 0, top: 0, right: 0, bottom: 0 }}
        className={styles.appInterfaceContainer}
      >
        <TopBar />
        <SideBar messages={messages} />

        <div className={styles.kurisuContainer}>
          
          {/* --- CHANGE 2: Removed <img> tag and added Live2DView --- */}
          <Live2DView 
            // Make sure this path exists in your 'public' folder:
            modelUrl="/kei_basic_free_t02.2048/kei_basic_free_t02.model3.json"
            width={500}
            height={800}
          />
          {/* --------------------------------------------------------- */}

          <div className={styles.chatContainer}>
            <div>
              {isThinking ? (
                <p className={styles.loading}>Thinking</p>
              ) : (
                <p>"{currentKirisuMessage}"</p>
              )}
            </div>

            <div className={styles.kurisuNameContainer}>
              <div className={styles.nameLine} />
              Makise Kurisu
              <div className={styles.nameLine} />
            </div>

            <button
              onClick={() => setIsOpen(true)}
              className={styles.openModalButton}
            >
              <FiMessageCircle size={32} />
            </button>

            <Modal
              isOpen={modalIsOpen}
              overlayClassName={styles.modalOverlay}
              className={styles.modalContainer}
              onRequestClose={() => setIsOpen(false)}
            >
              <div draggable={false} className={styles.modalContentContainer}>
                <div className={styles.inputContainer}>
                  <div className={styles.searchContainer}>
                    <IoIosSearch
                      className={styles.serchIcon}
                      onClick={() => setTypingMessage('')}
                    />
                  </div>

                  <input
                    type="text"
                    placeholder="Send a message to Kurisu..."
                    onChange={(e) => setTypingMessage(e.target.value)}
                    value={typingMessage}
                    onKeyDown={(e) => applyEffects(e)}
                  />

                  <button
                    type="button"
                    onClick={voiceSend}
                    disabled={isListening || isThinking}
                    style={{
                      cursor: isListening ? 'not-allowed' : 'pointer',
                      background: 'transparent',
                      border: 'none',
                      fontSize: '20px',
                      padding: '0 8px',
                    }}
                    title="Speak Bangla"
                  >
                    {isListening ? '🎙️' : '🎤'}
                  </button>

                  <div
                    className={styles.sendMessageContainer}
                    onClick={() => sendAndRespond()}
                  >
                    <BsFillSendFill />
                  </div>
                </div>

                <button type="button" onClick={() => setIsOpen(false)}>
                  <AiOutlineClose
                    className={styles.closeModalButton}
                    size={32}
                  />
                </button>
              </div>
            </Modal>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

// --- CHANGE 3: Removed <Live2DModelView /> from here ---