
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useMessageStore } from '../store/useMessageStore';
import {
  Send,
  Search,
  MessageSquare,
  CheckCheck,
  Store,
  Users,
  Plus,
  Check,
  Loader2,
  ArrowLeft,
  Headphones,
  X,
  Sparkles,
  MoreHorizontal,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { t } from '../i18n';
import { toast } from '../components/MessageModal';
import type { Conversation } from '../types';

const SUPPORT_CONVERSATION_ID = -1;

const MotionButton = motion.button;

export default function Messages() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const {
    messages,
    conversations,
    isLoading,
    currentConversation,
    fetchConversations,
    fetchMessages,
    sendMessage,
    markAsRead,
    setCurrentConversation,
  } = useMessageStore();

  const [messageText, setMessageText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [showMobileChat, setShowMobileChat] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isAdmin = user?.is_staff === true;

  const handlePageBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(isAdmin ? '/admin' : '/');
    }
  };

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (currentConversation) {
      fetchMessages(currentConversation);
    }
  }, [currentConversation, fetchMessages]);

  useEffect(() => {
    const unreadMessages = messages.filter(
      (msg) => !msg.is_read && (
        msg.receiver === user?.id ||
        (isAdmin && msg.receiver_is_staff)
      )
    );

    unreadMessages.forEach((msg) => {
      markAsRead(msg.message_id || msg.id);
    });
  }, [messages, user?.id, isAdmin, markAsRead]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end',
    });
  }, [messages]);

  const formatMessageTime = (dateString: string) => {
    if (!dateString) return '';

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return '';

    const diffHours =
      (Date.now() - date.getTime()) / (1000 * 60 * 60);

    if (diffHours < 24) {
      return formatDistanceToNow(date, { addSuffix: true });
    }

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const getOtherParticipantName = (conversation: Conversation) => {
    return isAdmin
      ? conversation.full_name || conversation.username || 'Customer'
      : 'Melake Mihiret Support';
  };

  const selectedConversation = conversations.find(
    (conv) => conv.user_id === currentConversation
  );

  const filteredConversations = conversations.filter((conv) => {
    const search = searchTerm.toLowerCase();

    return (
      conv.full_name?.toLowerCase().includes(search) ||
      conv.username?.toLowerCase().includes(search)
    );
  });

  const handleSelectConversation = async (userId: number) => {
    setCurrentConversation(userId);
    setShowNewMessage(false);
    setShowMobileChat(true);
    setSearchTerm('');

    await fetchMessages(userId);

    setTimeout(() => {
      inputRef.current?.focus();
    }, 150);
  };

  const handleStartNewMessage = () => {
    setShowNewMessage(true);
    setCurrentConversation(null);
    setMessageText('');
    setShowMobileChat(true);

    setTimeout(() => {
      inputRef.current?.focus();
    }, 150);
  };

  const handleBackToConversations = () => {
    setShowMobileChat(false);
  };

  const handleSendMessage = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    const trimmedMessage = messageText.trim();

    if (!trimmedMessage || isSending) return;

    setIsSending(true);

    try {
      const receiverId = isAdmin
        ? currentConversation || undefined
        : undefined;

      await sendMessage(receiverId, trimmedMessage);

      setMessageText('');

      if (!isAdmin && currentConversation === null) {
        setCurrentConversation(SUPPORT_CONVERSATION_ID);
        setShowNewMessage(false);
      }

      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({
          behavior: 'smooth',
        });
      }, 100);

      setTimeout(() => inputRef.current?.focus(), 150);
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error(t('Could not send your message. Please try again.'));
    } finally {
      setIsSending(false);
    }
  };

  const isSendEnabled =
    messageText.trim().length > 0 && !isSending;

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#faf9f7] px-3 py-5 sm:px-6 sm:py-8 lg:px-8">

      <div className="mx-auto max-w-[1500px]">

        {/* Page Heading */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">

          <div>
            <button
              type="button"
              onClick={handlePageBack}
              className="mb-4 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#81756b] transition-colors hover:bg-white hover:text-[#a77b55]"
            >
              <ArrowLeft size={15} />
              {t('Back')}
            </button>

            <div className="mb-2 flex items-center gap-2">
              <span className="h-px w-7 bg-[#b38b68]" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#a77b55]">
                {t('Personal assistance')}
              </span>
            </div>

            <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#29231f] sm:text-4xl">
              {t(isAdmin ? 'Customer Messages' : 'Messages')}
            </h1>

            <p className="mt-2 text-sm text-[#93877e]">
              {isAdmin
                ? t('Connect with your customers and provide excellent service.')
                : t('We are here to help with your shopping experience.')}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#93877e]">
            <span className="h-2 w-2 rounded-full bg-[#8caa83]" />
            {t('Customer support')}
          </div>

        </div>

        {/* Main Messaging Container */}
        <div className="flex h-[calc(100vh-220px)] min-h-[560px] overflow-hidden rounded-[24px] border border-[#eee8e1] bg-white shadow-[0_15px_60px_rgba(65,48,32,0.05)]">

          {/* Conversations Sidebar */}
          <aside
            className={`${
              showMobileChat ? 'hidden md:flex' : 'flex'
            } w-full shrink-0 flex-col border-r border-[#f0ebe5] bg-[#fdfcfb] md:w-[320px] lg:w-[370px]`}
          >

            {/* Sidebar Header */}
            <div className="border-b border-[#f0ebe5] px-5 py-6 sm:px-6">

              <div className="flex items-center justify-between">

                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#b18b69]">
                    {t('Inbox')}
                  </p>

                  <h2 className="mt-1 font-serif text-xl font-semibold text-[#29231f]">
                    {t('Conversations')}
                  </h2>
                </div>

                {!isAdmin && (
                  <MotionButton
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={handleStartNewMessage}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-[#a77b55] text-white shadow-md shadow-[#a77b55]/20 transition-colors hover:bg-[#916744]"
                    aria-label={t('Start new conversation')}
                  >
                    <Plus size={19} />
                  </MotionButton>
                )}

              </div>

              {/* Search */}
              {conversations.length > 0 && (
                <div className="relative mt-6">

                  <Search
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#b4a99f]"
                  />

                  <input
                    type="text"
                    placeholder={
                      isAdmin
                        ? t('Search customers...')
                        : t('Search conversations...')
                    }
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full rounded-xl border border-[#eee8e1] bg-white py-3 pl-11 pr-4 text-sm text-[#29231f] outline-none transition-all placeholder:text-[#b8aea5] focus:border-[#c5a383] focus:ring-2 focus:ring-[#c5a383]/10"
                  />

                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a99c91] hover:text-[#29231f]"
                    >
                      <X size={15} />
                    </button>
                  )}

                </div>
              )}

            </div>

            {/* Conversation List */}
            <div className="flex-1 overflow-y-auto">

              {isLoading ? (
                <div className="flex h-48 items-center justify-center">
                  <Loader2
                    size={27}
                    className="animate-spin text-[#a77b55]"
                  />
                </div>
              ) : conversations.length === 0 && !showNewMessage ? (

                <div className="flex h-full flex-col items-center justify-center px-6 text-center">

                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#f5eee7]">
                    <MessageSquare
                      size={27}
                      className="text-[#a77b55]"
                    />
                  </div>

                  <h3 className="font-serif text-lg font-semibold text-[#29231f]">
                    {t('No conversations yet')}
                  </h3>

                  <p className="mt-2 max-w-[230px] text-xs leading-6 text-[#9a8e84]">
                    {isAdmin
                      ? t('Customer conversations will appear here.')
                      : t('Start a conversation with our support team.')}
                  </p>

                  {!isAdmin && (
                    <button
                      onClick={handleStartNewMessage}
                      className="mt-5 rounded-full bg-[#a77b55] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#916744]"
                    >
                      {t('Start a conversation')}
                    </button>
                  )}

                </div>

              ) : showNewMessage ? (

                <div className="flex h-full flex-col items-center justify-center px-6 text-center">

                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#f5eee7]">
                    <Headphones
                      size={27}
                      className="text-[#a77b55]"
                    />
                  </div>

                  <h3 className="font-serif text-lg font-semibold text-[#29231f]">
                    {t('Melake Mihiret Support')}
                  </h3>

                  <p className="mt-2 text-xs leading-6 text-[#9a8e84]">
                    {t('Send us a message. Our team will be happy to assist you.')}
                  </p>

                </div>

              ) : filteredConversations.length === 0 ? (

                <div className="px-5 py-12 text-center">
                  <Search
                    size={25}
                    className="mx-auto mb-3 text-[#b8aea5]"
                  />
                  <p className="text-sm text-[#93877e]">
                    {t('No matching conversations')}
                  </p>
                </div>

              ) : (

                <AnimatePresence mode="popLayout">

                  {filteredConversations.map((conv) => {

                    const isActive =
                      currentConversation === conv.user_id;

                    return (
                      <MotionButton
                        key={conv.user_id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        onClick={() =>
                          handleSelectConversation(conv.user_id)
                        }
                        className={`relative flex w-full items-center gap-3 border-b border-[#f4f0ec] px-5 py-4 text-left transition-all hover:bg-[#faf7f3] sm:px-6 ${
                          isActive ? 'bg-[#f7f1eb]' : 'bg-transparent'
                        }`}
                      >

                        {isActive && (
                          <span className="absolute bottom-0 left-0 top-0 w-[3px] bg-[#a77b55]" />
                        )}

                        {/* Avatar */}
                        <div className="relative shrink-0">

                          <div
                            className={`flex h-12 w-12 items-center justify-center rounded-full ${
                              isAdmin
                                ? 'bg-[#eee7df]'
                                : 'bg-[#f2e8de]'
                            }`}
                          >
                            {isAdmin ? (
                              <Users
                                size={20}
                                className="text-[#a77b55]"
                              />
                            ) : (
                              <Store
                                size={20}
                                className="text-[#a77b55]"
                              />
                            )}
                          </div>

                          {conv.unread_count > 0 && (
                            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#a77b55] px-1 text-[9px] font-bold text-white">
                              {conv.unread_count > 9
                                ? '9+'
                                : conv.unread_count}
                            </span>
                          )}

                        </div>

                        {/* Conversation Details */}
                        <div className="min-w-0 flex-1">

                          <div className="flex items-center justify-between gap-2">

                            <h3 className="truncate text-sm font-semibold text-[#39312b]">
                              {getOtherParticipantName(conv)}
                            </h3>

                            <span className="shrink-0 text-[10px] text-[#a99e94]">
                              {formatMessageTime(conv.last_message_time)}
                            </span>

                          </div>

                          <div className="mt-1 flex items-center justify-between gap-2">

                            <p className="truncate text-xs text-[#9b9086]">
                              {conv.last_message || t('Start chatting')}
                            </p>

                            {conv.unread_count > 0 && (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#a77b55]" />
                            )}

                          </div>

                        </div>

                      </MotionButton>
                    );
                  })}

                </AnimatePresence>

              )}

            </div>

            {/* Sidebar Footer */}
            <div className="border-t border-[#f0ebe5] px-5 py-4">

              <div className="flex items-center gap-3">

                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f2e8de]">
                  <Sparkles
                    size={16}
                    className="text-[#a77b55]"
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#51463d]">
                    Melake Mihiret
                  </p>
                  <p className="text-[10px] text-[#a99e94]">
                    {t('Luxury beauty experience')}
                  </p>
                </div>

              </div>

            </div>

          </aside>

          {/* Chat Area */}
          <main
            className={`${
              showMobileChat ? 'flex' : 'hidden md:flex'
            } min-w-0 flex-1 flex-col bg-white`}
          >

            {currentConversation || showNewMessage ? (

              <>

                {/* Chat Header */}
                <div className="flex items-center justify-between border-b border-[#f0ebe5] bg-white px-4 py-4 sm:px-6 sm:py-5">

                  <div className="flex min-w-0 items-center gap-3">

                    <button
                      onClick={handleBackToConversations}
                      className="mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#81756b] transition-colors hover:bg-[#f6f1ec] md:hidden"
                      aria-label={t('Back to conversations')}
                    >
                      <ArrowLeft size={19} />
                    </button>

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f3e9df]">
                      {isAdmin ? (
                        <Users
                          size={20}
                          className="text-[#a77b55]"
                        />
                      ) : (
                        <Store
                          size={20}
                          className="text-[#a77b55]"
                        />
                      )}
                    </div>

                    <div className="min-w-0">

                      <h2 className="truncate font-serif text-base font-semibold text-[#302820] sm:text-lg">
                        {currentConversation
                          ? isAdmin
                            ? selectedConversation?.full_name ||
                              t('Customer')
                            : t('Melake Mihiret Support')
                          : t('New Message')}
                      </h2>

                      <div className="mt-1 flex items-center gap-1.5">

                        <span className="h-1.5 w-1.5 rounded-full bg-[#8caa83]" />

                        <p className="text-[10px] text-[#9b9086]">
                          {currentConversation
                            ? isAdmin
                              ? t('Customer')
                              : t('Usually replies within hours')
                            : t('Send a message to our support team')}
                        </p>

                      </div>

                    </div>

                  </div>

                  <button
                    className="hidden h-9 w-9 items-center justify-center rounded-full text-[#a99e94] transition-colors hover:bg-[#f7f3ef] hover:text-[#8b725e] sm:flex"
                    aria-label={t('More options')}
                    type="button"
                  >
                    <MoreHorizontal size={21} />
                  </button>

                </div>

                {/* Messages */}
                <div className="flex-1 space-y-5 overflow-y-auto bg-[#fdfcfb] px-4 py-6 sm:px-7 sm:py-8">

                  {/* Intro Message */}
                  {messages.length === 0 && !showNewMessage && (
                    <div className="flex min-h-[250px] flex-col items-center justify-center text-center">

                      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#eee4da] bg-[#f8f3ee]">
                        <MessageSquare
                          size={26}
                          className="text-[#a77b55]"
                        />
                      </div>

                      <h3 className="font-serif text-xl font-semibold text-[#342b24]">
                          {t('Start a conversation')}
                        </h3>

                      <p className="mt-2 max-w-xs text-xs leading-6 text-[#a0958a]">
                        {t('Send your first message and our team will be happy to help.')}
                      </p>

                    </div>
                  )}

                  {/* New Conversation Welcome */}
                  {messages.length === 0 && showNewMessage && (
                    <div className="flex min-h-[250px] flex-col items-center justify-center text-center">

                      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#eee4da] bg-[#f8f3ee]">
                        <Headphones
                          size={26}
                          className="text-[#a77b55]"
                        />
                      </div>

                      <h3 className="font-serif text-xl font-semibold text-[#342b24]">
                        {t('How can we help you?')}
                      </h3>

                      <p className="mt-2 max-w-xs text-xs leading-6 text-[#a0958a]">
                        {t('Ask us about products, orders, delivery, or anything else.')}
                      </p>

                      <div className="mt-5 flex items-center gap-2 rounded-full border border-[#eee7df] bg-white px-4 py-2">
                        <Sparkles
                          size={13}
                          className="text-[#b18b69]"
                        />
                        <span className="text-[10px] tracking-wide text-[#968779]">
                          {t('Personalized customer support')}
                        </span>
                      </div>

                    </div>
                  )}

                  {/* Message List */}
                  <AnimatePresence initial={false}>

                    {messages.map((msg) => {

                      const isOwnMessage =
                        msg.sender === user?.id;

                      return (
                        <motion.div
                          key={msg.message_id || msg.id}
                          initial={{
                            opacity: 0,
                            y: 12,
                            scale: 0.98,
                          }}
                          animate={{
                            opacity: 1,
                            y: 0,
                            scale: 1,
                          }}
                          className={`flex ${
                            isOwnMessage
                              ? 'justify-end'
                              : 'justify-start'
                          }`}
                        >

                          {!isOwnMessage && (
                            <div className="mr-2 mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f0e6dc]">
                              <Store
                                size={14}
                                className="text-[#a77b55]"
                              />
                            </div>
                          )}

                          <div
                            className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[70%] ${
                              isOwnMessage
                                ? 'rounded-br-[5px] bg-[#a77b55] text-white'
                                : 'rounded-bl-[5px] border border-[#eee8e1] bg-white text-[#443a32]'
                            }`}
                          >

                            <p className="whitespace-pre-wrap break-words text-sm leading-6">
                              {msg.message}
                            </p>

                            <div
                              className={`mt-2 flex items-center justify-end gap-1.5 text-[10px] ${
                                isOwnMessage
                                  ? 'text-white/70'
                                  : 'text-[#a99e94]'
                              }`}
                            >

                              <span>
                                {formatMessageTime(msg.created_at)}
                              </span>

                              {isOwnMessage && (
                                msg.is_read ? (
                                  <CheckCheck size={13} />
                                ) : (
                                  <Check
                                    size={13}
                                    className="opacity-70"
                                  />
                                )
                              )}

                            </div>

                          </div>

                        </motion.div>
                      );
                    })}

                  </AnimatePresence>

                  <div ref={messagesEndRef} />

                </div>

                {/* Message Input */}
                <div className="border-t border-[#f0ebe5] bg-white px-4 py-4 sm:px-6 sm:py-5">

                  <form
                    onSubmit={handleSendMessage}
                    className="flex items-end gap-3"
                  >

                    <div className="relative flex-1">

                      <input
                        ref={inputRef}
                        type="text"
                        value={messageText}
                        onChange={(e) =>
                          setMessageText(e.target.value)
                        }
                        placeholder={t('Write your message...')}
                        disabled={isSending}
                        className="w-full rounded-full border border-[#eee7df] bg-[#fdfcfb] px-5 py-3.5 text-sm text-[#342b24] outline-none transition-all placeholder:text-[#b5aaa0] focus:border-[#c5a383] focus:bg-white focus:ring-2 focus:ring-[#c5a383]/10 disabled:opacity-60"
                      />

                    </div>

                    <MotionButton
                      type="submit"
                      whileHover={
                        isSendEnabled ? { scale: 1.05 } : {}
                      }
                      whileTap={
                        isSendEnabled ? { scale: 0.94 } : {}
                      }
                      disabled={!isSendEnabled}
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-md transition-all ${
                        isSendEnabled
                          ? 'bg-[#a77b55] text-white shadow-[#a77b55]/20 hover:bg-[#916744]'
                          : 'cursor-not-allowed bg-[#eee9e3] text-[#b8aea5]'
                      }`}
                      aria-label={t('Send message')}
                    >

                      {isSending ? (
                        <Loader2
                          size={19}
                          className="animate-spin"
                        />
                      ) : (
                        <Send size={18} />
                      )}

                    </MotionButton>

                  </form>

                  <p className="mt-3 text-center text-[10px] tracking-wide text-[#b1a69c]">
                    {t('MELAKE MIHIRET · CUSTOMER CARE')}
                  </p>

                </div>

              </>

            ) : (

              /* Empty Chat Screen */
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">

                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mb-7 flex h-24 w-24 items-center justify-center rounded-full border border-[#eee5dc] bg-[#f8f3ee]"
                >
                  <MessageSquare
                    size={38}
                    strokeWidth={1.2}
                    className="text-[#a77b55]"
                  />
                </motion.div>

                <div className="mb-3 flex items-center gap-2">
                  <span className="h-px w-6 bg-[#b38b68]" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#a77b55]">
                    {t('We are here for you')}
                  </span>
                  <span className="h-px w-6 bg-[#b38b68]" />
                </div>

                <h2 className="font-serif text-2xl font-semibold text-[#302820] sm:text-3xl">
                  {isAdmin
                    ? t('Select a Customer')
                    : t('A Personal Touch')}
                </h2>

                <p className="mt-3 max-w-sm text-sm leading-7 text-[#9a8e84]">
                  {isAdmin
                    ? t('Choose a customer from your conversations to start providing personalized assistance.')
                    : t('Have a question about our products or your order? Our support team is just one message away.')}
                </p>

                {!isAdmin && (
                  <MotionButton
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleStartNewMessage}
                    className="mt-7 flex items-center gap-2 rounded-full bg-[#a77b55] px-7 py-3.5 text-sm font-medium text-white shadow-lg shadow-[#a77b55]/20 transition-colors hover:bg-[#916744]"
                  >
                    <Plus size={17} />
                    {t('Start a Conversation')}
                  </MotionButton>
                )}

                <div className="mt-12 flex items-center gap-2 text-[10px] tracking-[0.2em] text-[#b6a99c]">
                  <Sparkles size={13} />
                  {t('MELAKE MIHIRET COSMETICS')}
                </div>

              </div>

            )}

          </main>

        </div>

      </div>

    </div>
  );
}
