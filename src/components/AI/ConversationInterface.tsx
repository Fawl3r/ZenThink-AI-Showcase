/**
 * Advanced AI Conversation Interface
 * Demonstrates sophisticated React Native component architecture with
 * real-time messaging, voice integration, and intelligent UI adaptation.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { conversationService } from '../../services/ai/conversationService';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { AIResponse, Message } from '../../types';

interface ConversationInterfaceProps {
  onMoodChange?: (mood: string) => void;
  onSuggestionSelect?: (suggestion: string) => void;
  initialMessage?: string;
  personality?: 'empathetic' | 'analytical' | 'supportive';
}

const { width } = Dimensions.get('window');

export const ConversationInterface: React.FC<ConversationInterfaceProps> = ({
  onMoodChange,
  onSuggestionSelect,
  initialMessage,
  personality = 'empathetic'
}) => {
  // State management
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [currentMood, setCurrentMood] = useState<string>('neutral');
  const [suggestions, setSuggestions] = useState<string[]>([]);

  // Refs and animations
  const scrollViewRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);
  const typingAnimation = useRef(new Animated.Value(0)).current;
  const messageAnimation = useRef(new Animated.Value(0)).current;

  // Hooks
  const { user } = useAuth();
  const { colors, isDark } = useTheme();

  // Initialize conversation
  useEffect(() => {
    if (initialMessage) {
      handleSendMessage(initialMessage);
    }
  }, [initialMessage]);

  // Typing animation
  useEffect(() => {
    if (isTyping) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(typingAnimation, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(typingAnimation, {
            toValue: 0,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      typingAnimation.setValue(0);
    }
  }, [isTyping, typingAnimation]);

  /**
   * Handle sending a message with advanced error handling and UX
   */
  const handleSendMessage = useCallback(async (text: string) => {
    if (!text.trim() || !user) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: text.trim(),
      isUser: true,
      timestamp: new Date(),
      mood: currentMood
    };

    // Add user message immediately for better UX
    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);
    setIsTyping(true);

    try {
      // Generate AI response
      const aiResponse: AIResponse = await conversationService.generateResponse(
        text.trim(),
        user.id,
        currentMood
      );

      // Create AI message
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: aiResponse.message,
        isUser: false,
        timestamp: new Date(),
        suggestions: aiResponse.suggestions,
        moodInsights: aiResponse.moodInsights
      };

      // Animate message appearance
      Animated.timing(messageAnimation, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      // Add AI message
      setMessages(prev => [...prev, aiMessage]);
      
      // Update suggestions
      if (aiResponse.suggestions) {
        setSuggestions(aiResponse.suggestions);
      }

      // Handle mood changes
      if (aiResponse.moodInsights && onMoodChange) {
        const moodInsight = aiResponse.moodInsights[0];
        if (moodInsight.includes('positive') || moodInsight.includes('happy')) {
          setCurrentMood('positive');
          onMoodChange('positive');
        } else if (moodInsight.includes('stressed') || moodInsight.includes('anxious')) {
          setCurrentMood('anxious');
          onMoodChange('anxious');
        }
      }

      // Auto-scroll to bottom
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);

    } catch (error) {
      console.error('Error sending message:', error);
      
      // Show error message
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: "I'm having trouble responding right now. Please try again.",
        isUser: false,
        timestamp: new Date(),
        isError: true
      };
      
      setMessages(prev => [...prev, errorMessage]);
      
      Alert.alert(
        'Connection Error',
        'Unable to connect to AI service. Please check your internet connection.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoading(false);
      setIsTyping(false);
    }
  }, [user, currentMood, onMoodChange, messageAnimation]);

  /**
   * Handle suggestion selection
   */
  const handleSuggestionSelect = useCallback((suggestion: string) => {
    setInputText(suggestion);
    inputRef.current?.focus();
    onSuggestionSelect?.(suggestion);
  }, [onSuggestionSelect]);

  /**
   * Render individual message with sophisticated styling
   */
  const renderMessage = useCallback((message: Message) => {
    const isUser = message.isUser;
    const messageStyle = isUser ? styles.userMessage : styles.aiMessage;
    const textStyle = isUser ? styles.userText : styles.aiText;

    return (
      <Animated.View
        key={message.id}
        style={[
          styles.messageContainer,
          { opacity: messageAnimation }
        ]}
      >
        <View style={[
          styles.messageBubble,
          messageStyle,
          { backgroundColor: isUser ? colors.primary : colors.surface }
        ]}>
          <Text style={[styles.messageText, textStyle, { color: isUser ? colors.onPrimary : colors.onSurface }]}>
            {message.text}
          </Text>
          
          {message.moodInsights && (
            <View style={styles.moodInsights}>
              {message.moodInsights.map((insight, index) => (
                <Text key={index} style={[styles.insightText, { color: colors.secondary }]}>
                  💡 {insight}
                </Text>
              ))}
            </View>
          )}
          
          <Text style={[styles.timestamp, { color: colors.onSurfaceVariant }]}>
            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </Animated.View>
    );
  }, [colors, messageAnimation]);

  /**
   * Render typing indicator
   */
  const renderTypingIndicator = () => {
    if (!isTyping) return null;

    return (
      <Animated.View style={[styles.typingContainer, { opacity: typingAnimation }]}>
        <View style={[styles.typingBubble, { backgroundColor: colors.surface }]}>
          <View style={styles.typingDots}>
            {[0, 1, 2].map((index) => (
              <Animated.View
                key={index}
                style={[
                  styles.typingDot,
                  { backgroundColor: colors.primary },
                  {
                    transform: [{
                      scale: typingAnimation.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange: [1, 1.2, 1],
                        extrapolate: 'clamp',
                      }),
                    }],
                  }
                ]}
              />
            ))}
          </View>
        </View>
      </Animated.View>
    );
  };

  /**
   * Render suggestions
   */
  const renderSuggestions = () => {
    if (suggestions.length === 0) return null;

    return (
      <View style={styles.suggestionsContainer}>
        <Text style={[styles.suggestionsTitle, { color: colors.onSurface }]}>
          Suggestions:
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {suggestions.map((suggestion, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.suggestionChip, { backgroundColor: colors.secondaryContainer }]}
              onPress={() => handleSuggestionSelect(suggestion)}
            >
              <Text style={[styles.suggestionText, { color: colors.onSecondaryContainer }]}>
                {suggestion}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Messages Area */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map(renderMessage)}
        {renderTypingIndicator()}
      </ScrollView>

      {/* Suggestions */}
      {renderSuggestions()}

      {/* Input Area */}
      <View style={[styles.inputContainer, { backgroundColor: colors.surface }]}>
        <View style={[styles.inputWrapper, { borderColor: colors.outline }]}>
          <TextInput
            ref={inputRef}
            style={[styles.textInput, { color: colors.onSurface }]}
            placeholder="Type your message..."
            placeholderTextColor={colors.onSurfaceVariant}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
            editable={!isLoading}
          />
          
          <TouchableOpacity
            style={[
              styles.sendButton,
              { backgroundColor: inputText.trim() ? colors.primary : colors.surfaceVariant }
            ]}
            onPress={() => handleSendMessage(inputText)}
            disabled={!inputText.trim() || isLoading}
          >
            <Ionicons
              name="send"
              size={20}
              color={inputText.trim() ? colors.onPrimary : colors.onSurfaceVariant}
            />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  messagesContent: {
    paddingVertical: 16,
  },
  messageContainer: {
    marginVertical: 4,
  },
  messageBubble: {
    maxWidth: width * 0.8,
    padding: 12,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  userMessage: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  aiMessage: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  moodInsights: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  insightText: {
    fontSize: 14,
    fontStyle: 'italic',
    marginBottom: 4,
  },
  timestamp: {
    fontSize: 12,
    marginTop: 4,
    opacity: 0.7,
  },
  typingContainer: {
    marginVertical: 4,
    alignSelf: 'flex-start',
  },
  typingBubble: {
    padding: 12,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
  },
  typingDots: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 2,
  },
  suggestionsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  suggestionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  suggestionChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  suggestionText: {
    fontSize: 14,
  },
  inputContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    maxHeight: 100,
    paddingVertical: 4,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
});
