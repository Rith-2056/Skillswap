import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { subscribeToMessages, sendMessage, markMessagesAsRead } from '../utils/chatService';
import { formatDistanceToNow, format } from 'date-fns';
import { Send, ChevronLeft, Loader2, Smile, Paperclip, Check, CheckCheck, Info } from 'lucide-react';
import { COMPONENT_STYLES, ANIMATION, A11Y } from '../utils/DesignSystem';

function ChatWindow({ chatId, currentUser, otherUser, onBack, requestTitle }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const messageContainerRef = useRef(null);

  // Subscribe to messages on component mount
  useEffect(() => {
    if (!chatId || !currentUser) return;

    setLoading(true);
    const unsubscribe = subscribeToMessages(chatId, (messagesData) => {
      setMessages(messagesData);
      setLoading(false);
    });

    // Mark messages as read when chat is opened
    markMessagesAsRead(chatId, currentUser.uid);

    return () => {
      unsubscribe();
    };
  }, [chatId, currentUser]);

  // Scroll to bottom whenever messages change
  useEffect(() => {
    const container = messageContainerRef.current;
    if (!container) return;

    const isAtBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150;

    if (isAtBottom || messages.length > 0 && messages[messages.length - 1]?.senderId === currentUser?.uid) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, currentUser?.uid]);

  // Handle scroll to show/hide scroll button
  useEffect(() => {
    const container = messageContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const isAtBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150;
      setShowScrollButton(!isAtBottom && messages.length > 0);
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [messages.length]);

  // Auto-focus the input field when the component mounts
  useEffect(() => {
    const isMobile = window.innerWidth < 768;
    if (!isMobile) {
      inputRef.current?.focus();
    }
  }, []);

  // Handle sending a message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !currentUser || isSending) return;

    try {
      setIsSending(true);
      await sendMessage(chatId, currentUser.uid, newMessage);
      setNewMessage('');
      inputRef.current?.focus();
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  // Format timestamp
  const formatMessageTime = (timestamp) => {
    if (!timestamp) return '';
    try {
      const now = new Date();
      const messageDate = timestamp instanceof Date ? timestamp : new Date(timestamp);
      const diffInHours = (now - messageDate) / (1000 * 60 * 60);

      if (diffInHours < 24) {
        return format(messageDate, 'h:mm a');
      } else if (diffInHours < 48) {
        return `Yesterday ${format(messageDate, 'h:mm a')}`;
      } else {
        return format(messageDate, 'MMM d, h:mm a');
      }
    } catch (error) {
      return '';
    }
  };

  // Group messages by sender for better UI
  const groupedMessages = messages.reduce((groups, message, index) => {
    const prevMessage = index > 0 ? messages[index - 1] : null;
    const isSameSender = prevMessage && prevMessage.senderId === message.senderId;
    const timeDiff = prevMessage ? (message.timestamp - prevMessage.timestamp) / 1000 / 60 : 0; // in minutes

    if (isSameSender && timeDiff < 5) {
      groups[groups.length - 1].messages.push(message);
    } else {
      groups.push({
        senderId: message.senderId,
        messages: [message]
      });
    }
    return groups;
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full bg-gradient-to-b from-neutral-50 to-white rounded-xl overflow-hidden border border-neutral-200 shadow-xl"
      role="region"
      aria-label="Chat conversation"
    >
      {/* Chat Header */}
      <div className="bg-gradient-to-r from-primary-600 via-primary-500 to-secondary-500 text-white p-4 flex items-center shadow-md">
        <button
          onClick={onBack}
          className="mr-3 p-2 rounded-full bg-white/20 hover:bg-white/30 transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-white/50"
          aria-label="Go back"
        >
          <ChevronLeft size={20} />
        </button>

        <div className="flex items-center flex-1 overflow-hidden">
          {otherUser?.photoURL ? (
            <img
              src={otherUser.photoURL}
              alt=""
              aria-hidden="true"
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-full mr-3 border-2 border-white shadow-lg shrink-0"
            />
          ) : (
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full mr-3 bg-white flex items-center justify-center text-primary-700 font-bold border-2 border-white shadow-lg shrink-0 text-lg">
              {otherUser?.displayName?.charAt(0) || '?'}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-lg truncate">
              {otherUser?.displayName || 'Chat'}
            </h3>
            {requestTitle && (
              <div className="flex items-center text-xs text-white/90 mt-0.5">
                <Info size={12} className="mr-1 shrink-0" />
                <span className="truncate">{requestTitle}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Messages Container */}
      <div
        ref={messageContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAwIDEwIEwgNDAgMTAgTSAxMCAwIEwgMTAgNDAgTSAwIDIwIEwgNDAgMjAgTSAyMCAwIEwgMjAgNDAgTSAwIDMwIEwgNDAgMzAgTSAzMCAwIEwgMzAgNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMDAwMCIgb3BhY2l0eT0iMC4wMiIgc3Ryb2tlLXdpZHRoPSIxIi8+PC9wYXR0ZXJuPjwvZGVmcz48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSJ1cmwoI2dyaWQpIi8+PC9zdmc+')] bg-repeat"
        role="log"
        aria-live="polite"
        aria-atomic="false"
      >
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <div className="text-center">
              <Loader2 className="animate-spin w-10 h-10 text-primary-500 mx-auto mb-3" />
              <p className="text-neutral-500 text-sm">Loading messages...</p>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-neutral-500 p-4 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-primary-100 to-secondary-100 rounded-full flex items-center justify-center mb-4">
              <Send size={32} className="text-primary-600" />
            </div>
            <p className="text-lg font-medium mb-2 text-neutral-700">No messages yet</p>
            <p className="text-sm text-neutral-500">Start the conversation by sending a message below</p>
          </div>
        ) : (
          <>
            <AnimatePresence initial={false}>
              {groupedMessages.map((group, groupIndex) => {
                const isCurrentUser = group.senderId === currentUser?.uid;
                return (
                  <motion.div
                    key={`group-${groupIndex}`}
                    className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className={`flex items-end gap-2 max-w-[85%] sm:max-w-[75%] ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}>
                      {!isCurrentUser && (
                        <div className="w-8 h-8 rounded-full shrink-0 mb-1">
                          {otherUser?.photoURL ? (
                            <img
                              src={otherUser.photoURL}
                              alt=""
                              className="w-full h-full rounded-full border-2 border-white shadow"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-primary-300 to-secondary-300 rounded-full flex items-center justify-center text-white font-bold text-sm">
                              {otherUser?.displayName?.charAt(0) || '?'}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="space-y-1 flex-1">
                        {group.messages.map((message, msgIndex) => (
                          <motion.div
                            key={message.id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.2, delay: msgIndex * 0.05 }}
                            className={`group ${isCurrentUser ? 'text-right' : 'text-left'}`}
                          >
                            <div
                              className={`inline-block rounded-2xl px-4 py-2.5 shadow-sm ${
                                isCurrentUser
                                  ? 'bg-gradient-to-r from-primary-500 to-primary-600 text-white'
                                  : 'bg-white border border-neutral-200 text-neutral-800'
                              } ${
                                msgIndex === 0
                                  ? (isCurrentUser ? 'rounded-tr-sm' : 'rounded-tl-sm')
                                  : ''
                              } ${
                                msgIndex === group.messages.length - 1
                                  ? (isCurrentUser ? 'rounded-br-sm' : 'rounded-bl-sm')
                                  : ''
                              }`}
                              role="article"
                              aria-label={`Message from ${isCurrentUser ? 'you' : otherUser?.displayName || 'other user'}`}
                            >
                              <div className="text-sm break-words whitespace-pre-wrap leading-relaxed">
                                {message.text}
                              </div>
                            </div>

                            {msgIndex === group.messages.length - 1 && (
                              <div
                                className={`flex items-center gap-1 mt-1 text-xs ${
                                  isCurrentUser ? 'justify-end' : 'justify-start'
                                } ${
                                  isCurrentUser ? 'text-primary-600' : 'text-neutral-500'
                                }`}
                              >
                                <time dateTime={message.timestamp?.toISOString?.() || ''}>
                                  {formatMessageTime(message.timestamp)}
                                </time>
                                {isCurrentUser && (
                                  <CheckCheck size={14} className="text-primary-500" />
                                )}
                              </div>
                            )}
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Scroll to bottom button */}
      <AnimatePresence>
        {showScrollButton && (
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            onClick={scrollToBottom}
            className="absolute bottom-20 right-6 bg-white shadow-lg rounded-full p-3 text-primary-600 hover:bg-primary-50 transition-colors border border-neutral-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
            aria-label="Scroll to bottom"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Message Input */}
      <div className="border-t border-neutral-200 bg-white p-4 shadow-md">
        <form
          onSubmit={handleSendMessage}
          className="flex items-end gap-2"
          aria-label="Message input form"
        >
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              placeholder="Type a message..."
              rows={1}
              className={`
                w-full px-4 py-3 pr-12 border border-neutral-300 rounded-2xl resize-none
                ${COMPONENT_STYLES.INPUT.FOCUS}
                focus:outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100
                transition-all max-h-32 min-h-[48px]
              `}
              style={{
                height: 'auto',
                minHeight: '48px',
                maxHeight: '128px',
              }}
              onInput={(e) => {
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
              }}
              aria-label="Type your message"
              disabled={isSending}
            />
          </div>

          <button
            type="submit"
            disabled={!newMessage.trim() || isSending}
            className={`shrink-0 w-12 h-12 rounded-full flex items-center justify-center transition-all transform ${
              !newMessage.trim() || isSending
                ? 'bg-neutral-300 text-neutral-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-primary-500 to-primary-600 text-white hover:from-primary-600 hover:to-primary-700 hover:scale-105 shadow-lg hover:shadow-xl'
            }`}
            aria-label="Send message"
          >
            {isSending ? (
              <Loader2 className="animate-spin w-5 h-5" />
            ) : (
              <Send size={20} />
            )}
          </button>
        </form>

        <div className="flex items-center justify-between mt-2 text-xs text-neutral-500">
          <span>Press Enter to send, Shift+Enter for new line</span>
        </div>
      </div>
    </motion.div>
  );
}

export default ChatWindow;
