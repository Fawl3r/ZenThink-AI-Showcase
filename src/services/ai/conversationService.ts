/**
 * Advanced AI Conversation Service
 * Demonstrates sophisticated AI integration with context management,
 * memory systems, and personalized response generation.
 */

import { supabase } from '../database/supabaseClient';
import { ConversationContext, AIResponse, UserProfile } from '../../types';

interface ConversationMemory {
  userId: string;
  context: ConversationContext;
  personality: string;
  moodHistory: string[];
  preferences: Record<string, any>;
}

class ConversationService {
  private memoryCache = new Map<string, ConversationMemory>();
  private readonly MAX_CONTEXT_LENGTH = 4000;
  private readonly PERSONALITY_PROMPTS = {
    empathetic: "You are a compassionate, understanding AI companion focused on mental wellness.",
    analytical: "You are a thoughtful, analytical AI that provides insights and patterns.",
    supportive: "You are a supportive, encouraging AI that helps users achieve their goals."
  };

  /**
   * Generate personalized AI response with context awareness
   */
  async generateResponse(
    userMessage: string,
    userId: string,
    currentMood?: string
  ): Promise<AIResponse> {
    try {
      // Retrieve user context and memory
      const memory = await this.getUserMemory(userId);
      
      // Build context-aware prompt
      const prompt = this.buildContextualPrompt(userMessage, memory, currentMood);
      
      // Call AI service with enhanced context
      const aiResponse = await this.callAIService(prompt);
      
      // Update user memory with new interaction
      await this.updateUserMemory(userId, userMessage, aiResponse);
      
      // Process and enhance response
      const enhancedResponse = await this.enhanceResponse(aiResponse, memory);
      
      return {
        message: enhancedResponse,
        context: memory.context,
        suggestions: this.generateSuggestions(memory),
        moodInsights: this.analyzeMoodContext(userMessage, currentMood),
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      console.error('Error generating AI response:', error);
      return this.getFallbackResponse(userMessage);
    }
  }

  /**
   * Build context-aware prompt for AI service
   */
  private buildContextualPrompt(
    message: string,
    memory: ConversationMemory,
    currentMood?: string
  ): string {
    const personality = this.PERSONALITY_PROMPTS[memory.personality as keyof typeof this.PERSONALITY_PROMPTS] || 
                       this.PERSONALITY_PROMPTS.empathetic;
    
    const contextSummary = this.summarizeContext(memory.context);
    const moodContext = currentMood ? `Current mood: ${currentMood}` : '';
    
    return `
      ${personality}
      
      User Context:
      - Previous conversations: ${contextSummary}
      - Mood history: ${memory.moodHistory.slice(-5).join(', ')}
      - User preferences: ${JSON.stringify(memory.preferences)}
      ${moodContext}
      
      Current message: "${message}"
      
      Respond with empathy, understanding, and personalized insights. 
      Keep responses conversational and supportive.
    `.trim();
  }

  /**
   * Retrieve and manage user conversation memory
   */
  private async getUserMemory(userId: string): Promise<ConversationMemory> {
    // Check cache first
    if (this.memoryCache.has(userId)) {
      return this.memoryCache.get(userId)!;
    }

    // Fetch from database
    const { data, error } = await supabase
      .from('conversation_memories')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      // Create new memory for new user
      const newMemory: ConversationMemory = {
        userId,
        context: { recentTopics: [], emotionalState: 'neutral' },
        personality: 'empathetic',
        moodHistory: [],
        preferences: {}
      };
      this.memoryCache.set(userId, newMemory);
      return newMemory;
    }

    const memory: ConversationMemory = {
      userId: data.user_id,
      context: data.context,
      personality: data.personality || 'empathetic',
      moodHistory: data.mood_history || [],
      preferences: data.preferences || {}
    };

    this.memoryCache.set(userId, memory);
    return memory;
  }

  /**
   * Update user memory with new interaction
   */
  private async updateUserMemory(
    userId: string,
    userMessage: string,
    aiResponse: string
  ): Promise<void> {
    const memory = this.memoryCache.get(userId);
    if (!memory) return;

    // Update context with new interaction
    memory.context.recentTopics.push({
      userMessage,
      aiResponse,
      timestamp: new Date().toISOString()
    });

    // Keep only recent topics to manage context length
    if (memory.context.recentTopics.length > 10) {
      memory.context.recentTopics = memory.context.recentTopics.slice(-10);
    }

    // Update database
    await supabase
      .from('conversation_memories')
      .upsert({
        user_id: userId,
        context: memory.context,
        personality: memory.personality,
        mood_history: memory.moodHistory,
        preferences: memory.preferences,
        updated_at: new Date().toISOString()
      });
  }

  /**
   * Call external AI service with error handling and retry logic
   */
  private async callAIService(prompt: string): Promise<string> {
    const maxRetries = 3;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await fetch('/api/ai/conversation', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.AI_API_KEY}`
          },
          body: JSON.stringify({ prompt, maxTokens: 500 })
        });

        if (!response.ok) {
          throw new Error(`AI service error: ${response.status}`);
        }

        const data = await response.json();
        return data.response || 'I understand. How can I help you further?';
        
      } catch (error) {
        lastError = error as Error;
        console.warn(`AI service attempt ${attempt} failed:`, error);
        
        if (attempt < maxRetries) {
          // Exponential backoff
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
        }
      }
    }

    throw lastError || new Error('AI service unavailable');
  }

  /**
   * Enhance AI response with personalization
   */
  private async enhanceResponse(
    response: string,
    memory: ConversationMemory
  ): Promise<string> {
    // Add personalized touches based on user preferences
    if (memory.preferences.encouragement) {
      response = this.addEncouragement(response);
    }
    
    if (memory.preferences.detailLevel === 'detailed') {
      response = this.addDetailedInsights(response);
    }

    return response;
  }

  /**
   * Generate contextual suggestions based on conversation
   */
  private generateSuggestions(memory: ConversationMemory): string[] {
    const suggestions = [];
    
    if (memory.moodHistory.includes('anxious')) {
      suggestions.push('Try a breathing exercise');
      suggestions.push('Practice mindfulness meditation');
    }
    
    if (memory.context.recentTopics.length > 5) {
      suggestions.push('Review your progress this week');
      suggestions.push('Set a new wellness goal');
    }

    return suggestions;
  }

  /**
   * Analyze mood context from conversation
   */
  private analyzeMoodContext(message: string, currentMood?: string): string[] {
    const insights = [];
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('stressed') || lowerMessage.includes('overwhelmed')) {
      insights.push('Consider stress management techniques');
    }
    
    if (lowerMessage.includes('happy') || lowerMessage.includes('excited')) {
      insights.push('Great to hear you\'re feeling positive!');
    }

    return insights;
  }

  /**
   * Fallback response for error cases
   */
  private getFallbackResponse(message: string): AIResponse {
    return {
      message: "I'm here to listen and support you. Could you tell me more about what's on your mind?",
      context: { recentTopics: [], emotionalState: 'neutral' },
      suggestions: ['Take a moment to breathe', 'Try journaling your thoughts'],
      moodInsights: ['I\'m here to help you process your feelings'],
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Summarize conversation context for prompt building
   */
  private summarizeContext(context: ConversationContext): string {
    if (context.recentTopics.length === 0) {
      return 'No previous conversations';
    }

    return context.recentTopics
      .slice(-3)
      .map(topic => `"${topic.userMessage}"`)
      .join(', ');
  }

  /**
   * Add encouragement to response
   */
  private addEncouragement(response: string): string {
    const encouragements = [
      'You\'re doing great!',
      'I believe in your ability to handle this.',
      'You\'ve shown strength in sharing this.'
    ];
    
    const randomEncouragement = encouragements[Math.floor(Math.random() * encouragements.length)];
    return `${response} ${randomEncouragement}`;
  }

  /**
   * Add detailed insights to response
   */
  private addDetailedInsights(response: string): string {
    return `${response} This pattern suggests you might benefit from exploring this topic further.`;
  }
}

export const conversationService = new ConversationService();
