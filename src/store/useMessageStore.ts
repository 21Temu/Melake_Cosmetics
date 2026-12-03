import { create } from 'zustand';
import type { Message, Conversation } from '../types';
import { apiClient } from '../api/client';

interface MessageState {
  messages: Message[];
  conversations: Conversation[];
  isLoading: boolean;
  currentConversation: number | null;
  fetchMessages: (userId: number) => Promise<void>;
  fetchConversations: () => Promise<void>;
  sendMessage: (receiverId: number | undefined, message: string) => Promise<void>;
  markAsRead: (messageId: number) => Promise<void>;
  setCurrentConversation: (userId: number | null) => void;
}

const SUPPORT_CONVERSATION_ID = -1;

export const useMessageStore = create<MessageState>((set, get) => ({
  messages: [],
  conversations: [],
  isLoading: false,
  currentConversation: null,

  fetchConversations: async () => {
    set({ isLoading: true });
    try {
      const response = await apiClient.get('messages/');
      const allMessages = response.data?.results || response.data || [];
      
      const currentUserStr = localStorage.getItem('user');
      const currentUser = currentUserStr ? JSON.parse(currentUserStr) : null;
      const isAdmin = currentUser?.is_staff === true;

      const conversationMap = new Map<number, Conversation>();

      allMessages.forEach((msg: Message) => {
        const otherUserId = isAdmin
          ? msg.sender_is_staff ? msg.receiver : msg.sender
          : SUPPORT_CONVERSATION_ID;
        const username = isAdmin
          ? msg.sender_is_staff ? msg.receiver_name : msg.sender_name
          : 'Customer support';
        const fullName = isAdmin
          ? msg.sender_is_staff ? msg.receiver_full_name : msg.sender_full_name
          : 'Melake Mihiret Support';
        const unread = isAdmin
          ? !msg.is_read && msg.receiver_is_staff
          : !msg.is_read && msg.receiver === currentUser?.id;

        if (!conversationMap.has(otherUserId)) {
          conversationMap.set(otherUserId, {
            user_id: otherUserId,
            username: username || `User ${otherUserId}`,
            full_name: fullName || username || `User ${otherUserId}`,
            last_message: msg.message,
            last_message_time: msg.created_at,
            unread_count: unread ? 1 : 0,
          });
        } else {
          const existing = conversationMap.get(otherUserId)!;
          if (new Date(msg.created_at) > new Date(existing.last_message_time)) {
            existing.last_message = msg.message;
            existing.last_message_time = msg.created_at;
          }
          if (unread) {
            existing.unread_count++;
          }
        }
      });
      
      const conversations = Array.from(conversationMap.values()).sort(
        (a, b) => new Date(b.last_message_time).getTime() - new Date(a.last_message_time).getTime()
      );
      
      set({ conversations, isLoading: false });
    } catch (error) {
      console.error('Error fetching conversations:', error);
      set({ isLoading: false });
    }
  },

  fetchMessages: async (userId: number) => {
    set({ isLoading: true, currentConversation: userId });
    try {
      const response = await apiClient.get(
        `messages/?conversation_with=${encodeURIComponent(userId)}`
      );
      const allMessages = response.data?.results || response.data || [];

      set({ messages: allMessages.sort((a: Message, b: Message) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      ), isLoading: false });
    } catch (error) {
      console.error('Error fetching messages:', error);
      set({ isLoading: false });
    }
  },

  sendMessage: async (receiverId: number | undefined, message: string) => {
    try {
      const payload: { message: string; receiver?: number } = { message };
      if (receiverId && receiverId > 0) {
        payload.receiver = receiverId;
      }

      const response = await apiClient.post('messages/', payload);
      
      const newMessage = response.data;
      set((state) => ({
        messages: [...state.messages, newMessage],
      }));
      
      await get().fetchConversations();

      if (receiverId) {
        await get().fetchMessages(receiverId);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  },

  markAsRead: async (messageId: number) => {
    try {
      await apiClient.post(`messages/${messageId}/mark_read/`);
      set((state) => ({
        messages: state.messages.map(msg =>
          msg.message_id === messageId ? { ...msg, is_read: true } : msg
        ),
      }));
      await get().fetchConversations();
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  },

  setCurrentConversation: (userId: number | null) => {
    set({ currentConversation: userId });
  },
}));
