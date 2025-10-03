/**
 * Advanced State Management with Zustand
 * Demonstrates sophisticated state management patterns including
 * persistence, middleware, and complex state operations.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Message, Conversation, AIResponse, UserMood } from '../types';

interface ConversationState {
  // State
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: Message[];
  isLoading: boolean;
  error: string | null;
  userMood: UserMood;
  conversationHistory: Record<string, Message[]>;
  
  // Actions
  createConversation: (title: string) => void;
  setActiveConversation: (id: string) => void;
  addMessage: (message: Message) => void;
  updateMessage: (id: string, updates: Partial<Message>) => void;
  deleteMessage: (id: string) => void;
  clearConversation: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  updateUserMood: (mood: UserMood) => void;
  loadConversationHistory: (conversationId: string) => void;
  saveConversationHistory: (conversationId: string) => void;
  searchMessages: (query: string) => Message[];
  getConversationStats: (conversationId: string) => ConversationStats;
  exportConversation: (conversationId: string) => string;
  importConversation: (data: string) => void;
}

interface ConversationStats {
  messageCount: number;
  averageResponseTime: number;
  moodTrends: Record<string, number>;
  topTopics: string[];
  conversationDuration: number;
}

export const useConversationStore = create<ConversationState>()(
  persist(
    immer((set, get) => ({
      // Initial state
      conversations: [],
      activeConversationId: null,
      messages: [],
      isLoading: false,
      error: null,
      userMood: {
        current: 'neutral',
        intensity: 5,
        history: [],
        lastUpdated: new Date().toISOString()
      },
      conversationHistory: {},

      // Create new conversation
      createConversation: (title: string) => {
        set((state) => {
          const newConversation: Conversation = {
            id: Date.now().toString(),
            title,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            messageCount: 0,
            lastMessage: null,
            tags: [],
            isArchived: false
          };

          state.conversations.unshift(newConversation);
          state.activeConversationId = newConversation.id;
          state.messages = [];
          state.conversationHistory[newConversation.id] = [];
        });
      },

      // Set active conversation
      setActiveConversation: (id: string) => {
        set((state) => {
          state.activeConversationId = id;
          state.messages = state.conversationHistory[id] || [];
        });
      },

      // Add message with sophisticated logic
      addMessage: (message: Message) => {
        set((state) => {
          // Add to current messages
          state.messages.push(message);
          
          // Update conversation history
          if (state.activeConversationId) {
            if (!state.conversationHistory[state.activeConversationId]) {
              state.conversationHistory[state.activeConversationId] = [];
            }
            state.conversationHistory[state.activeConversationId].push(message);
          }

          // Update conversation metadata
          const conversation = state.conversations.find(
            c => c.id === state.activeConversationId
          );
          
          if (conversation) {
            conversation.messageCount += 1;
            conversation.lastMessage = message.text;
            conversation.updatedAt = new Date().toISOString();
            
            // Auto-generate tags from message content
            const newTags = extractTags(message.text);
            conversation.tags = [...new Set([...conversation.tags, ...newTags])];
          }

          // Update user mood based on message sentiment
          if (message.mood) {
            state.userMood.history.push({
              mood: message.mood,
              timestamp: new Date().toISOString(),
              context: message.text.substring(0, 100)
            });
            
            // Keep only last 50 mood entries
            if (state.userMood.history.length > 50) {
              state.userMood.history = state.userMood.history.slice(-50);
            }
          }
        });
      },

      // Update message
      updateMessage: (id: string, updates: Partial<Message>) => {
        set((state) => {
          const messageIndex = state.messages.findIndex(m => m.id === id);
          if (messageIndex !== -1) {
            Object.assign(state.messages[messageIndex], updates);
          }

          // Update in conversation history
          if (state.activeConversationId) {
            const historyIndex = state.conversationHistory[state.activeConversationId]
              ?.findIndex(m => m.id === id);
            if (historyIndex !== -1) {
              Object.assign(
                state.conversationHistory[state.activeConversationId][historyIndex],
                updates
              );
            }
          }
        });
      },

      // Delete message
      deleteMessage: (id: string) => {
        set((state) => {
          state.messages = state.messages.filter(m => m.id !== id);
          
          if (state.activeConversationId) {
            state.conversationHistory[state.activeConversationId] = 
              state.conversationHistory[state.activeConversationId]?.filter(m => m.id !== id) || [];
          }
        });
      },

      // Clear conversation
      clearConversation: (id: string) => {
        set((state) => {
          state.conversationHistory[id] = [];
          if (state.activeConversationId === id) {
            state.messages = [];
          }
          
          const conversation = state.conversations.find(c => c.id === id);
          if (conversation) {
            conversation.messageCount = 0;
            conversation.lastMessage = null;
            conversation.updatedAt = new Date().toISOString();
          }
        });
      },

      // Set loading state
      setLoading: (loading: boolean) => {
        set((state) => {
          state.isLoading = loading;
        });
      },

      // Set error state
      setError: (error: string | null) => {
        set((state) => {
          state.error = error;
        });
      },

      // Update user mood
      updateUserMood: (mood: UserMood) => {
        set((state) => {
          state.userMood = {
            ...mood,
            lastUpdated: new Date().toISOString()
          };
        });
      },

      // Load conversation history
      loadConversationHistory: (conversationId: string) => {
        set((state) => {
          state.messages = state.conversationHistory[conversationId] || [];
        });
      },

      // Save conversation history
      saveConversationHistory: (conversationId: string) => {
        set((state) => {
          state.conversationHistory[conversationId] = [...state.messages];
        });
      },

      // Search messages with advanced filtering
      searchMessages: (query: string) => {
        const { messages } = get();
        const lowerQuery = query.toLowerCase();
        
        return messages.filter(message => 
          message.text.toLowerCase().includes(lowerQuery) ||
          message.mood?.toLowerCase().includes(lowerQuery) ||
          message.suggestions?.some(s => s.toLowerCase().includes(lowerQuery))
        );
      },

      // Get conversation statistics
      getConversationStats: (conversationId: string) => {
        const { conversationHistory, conversations } = get();
        const messages = conversationHistory[conversationId] || [];
        const conversation = conversations.find(c => c.id === conversationId);
        
        if (!conversation) {
          return {
            messageCount: 0,
            averageResponseTime: 0,
            moodTrends: {},
            topTopics: [],
            conversationDuration: 0
          };
        }

        // Calculate statistics
        const messageCount = messages.length;
        const userMessages = messages.filter(m => m.isUser);
        const aiMessages = messages.filter(m => !m.isUser);
        
        // Calculate average response time
        let totalResponseTime = 0;
        let responseCount = 0;
        
        for (let i = 0; i < messages.length - 1; i++) {
          if (messages[i].isUser && !messages[i + 1].isUser) {
            const responseTime = messages[i + 1].timestamp.getTime() - messages[i].timestamp.getTime();
            totalResponseTime += responseTime;
            responseCount++;
          }
        }
        
        const averageResponseTime = responseCount > 0 ? totalResponseTime / responseCount : 0;
        
        // Calculate mood trends
        const moodTrends: Record<string, number> = {};
        messages.forEach(message => {
          if (message.mood) {
            moodTrends[message.mood] = (moodTrends[message.mood] || 0) + 1;
          }
        });
        
        // Extract top topics (simplified)
        const topTopics = extractTopTopics(messages);
        
        // Calculate conversation duration
        const conversationDuration = messages.length > 0 
          ? messages[messages.length - 1].timestamp.getTime() - messages[0].timestamp.getTime()
          : 0;

        return {
          messageCount,
          averageResponseTime,
          moodTrends,
          topTopics,
          conversationDuration
        };
      },

      // Export conversation data
      exportConversation: (conversationId: string) => {
        const { conversationHistory, conversations } = get();
        const conversation = conversations.find(c => c.id === conversationId);
        const messages = conversationHistory[conversationId] || [];
        
        const exportData = {
          conversation,
          messages,
          exportedAt: new Date().toISOString(),
          version: '1.0'
        };
        
        return JSON.stringify(exportData, null, 2);
      },

      // Import conversation data
      importConversation: (data: string) => {
        try {
          const importData = JSON.parse(data);
          
          set((state) => {
            if (importData.conversation) {
              state.conversations.push(importData.conversation);
            }
            
            if (importData.messages) {
              state.conversationHistory[importData.conversation.id] = importData.messages;
            }
          });
        } catch (error) {
          console.error('Error importing conversation:', error);
          get().setError('Failed to import conversation data');
        }
      }
    })),
    {
      name: 'conversation-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        conversations: state.conversations,
        conversationHistory: state.conversationHistory,
        userMood: state.userMood
      }),
    }
  )
);

// Helper functions
function extractTags(text: string): string[] {
  const tags: string[] = [];
  const lowerText = text.toLowerCase();
  
  const tagKeywords = {
    'anxiety': ['anxious', 'worried', 'nervous', 'panic'],
    'depression': ['sad', 'down', 'hopeless', 'empty'],
    'stress': ['stressed', 'overwhelmed', 'pressure', 'tension'],
    'happiness': ['happy', 'joy', 'excited', 'positive'],
    'relationships': ['relationship', 'partner', 'family', 'friends'],
    'work': ['work', 'job', 'career', 'professional'],
    'health': ['health', 'medical', 'doctor', 'treatment']
  };
  
  Object.entries(tagKeywords).forEach(([tag, keywords]) => {
    if (keywords.some(keyword => lowerText.includes(keyword))) {
      tags.push(tag);
    }
  });
  
  return tags;
}

function extractTopTopics(messages: Message[]): string[] {
  const wordCount: Record<string, number> = {};
  
  messages.forEach(message => {
    const words = message.text.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 3);
    
    words.forEach(word => {
      wordCount[word] = (wordCount[word] || 0) + 1;
    });
  });
  
  return Object.entries(wordCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([word]) => word);
}
