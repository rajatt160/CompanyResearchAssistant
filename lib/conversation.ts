import { ChatMessage } from '@/types';

export class ConversationManager {
  private conversations: Map<string, ChatMessage[]> = new Map();

  getConversation(sessionId: string): ChatMessage[] {
    return this.conversations.get(sessionId) || [];
  }

  addMessage(sessionId: string, message: ChatMessage): void {
    const conversation = this.getConversation(sessionId);
    conversation.push(message);
    this.conversations.set(sessionId, conversation);
  }

  clearConversation(sessionId: string): void {
    this.conversations.delete(sessionId);
  }

  getAllConversations(): Map<string, ChatMessage[]> {
    return new Map(this.conversations);
  }
}

export const conversationManager = new ConversationManager();

