import styles from './Chat.module.css'

import type { MessageProps } from '../../@types/message'

interface ChatProps {
  messages: MessageProps[]
}

export function Chat({ messages }: ChatProps) {
  return (
    <div className={styles.messagesContainer}>
      {messages.map((chat) =>
        chat.sender === 'Amadeus' ? (
          <div className={styles.amadeusChatContainer} key={chat.id}>
            {chat.timestamp && <span>{chat.timestamp}</span>}
            <div className={styles.amadeusImg} />
            <div className={styles.message}>{chat.message}</div>
          </div>
        ) : (
          <div className={styles.userChatContainer} key={chat.id}>
            {chat.timestamp && <span>{chat.timestamp}</span>}
            <div className={styles.userImg} />
            <div className={styles.message}>{chat.message}</div>
          </div>
        )
      )}
    </div>
  )
}
