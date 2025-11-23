'use client';

import { useState, useRef, useEffect } from 'react';
import { ChatMessage, AccountPlan } from '@/types';
import MessageBubble from './MessageBubble';
import ResearchStatus from './ResearchStatus';
import AccountPlanView from './AccountPlanView';

const imgLogo = 'https://www.figma.com/api/mcp/asset/425db3fc-5e03-4f8d-90c0-ec66dbebf257';
const imgBackground = 'https://www.figma.com/api/mcp/asset/ed1c7ccd-f7e0-459c-b694-a003783b1901';
const imgVector = 'https://www.figma.com/api/mcp/asset/f603d710-40fb-48af-9ed6-84284137d680';

export default function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentTool, setCurrentTool] = useState<string | null>(null);
  const [currentAccountPlan, setCurrentAccountPlan] = useState<AccountPlan | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const sessionId = useRef(`session-${Date.now()}`);
  const shouldAutoScrollRef = useRef(true);
  const previousMessagesLengthRef = useRef(0);

  const scrollToBottom = (force = false) => {
    if (!force && !shouldAutoScrollRef.current) {
      return; // Don't auto-scroll if user has scrolled up
    }
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Check if user is near the bottom of the scroll container
  const checkIfNearBottom = () => {
    if (!messagesContainerRef.current) return true;
    const container = messagesContainerRef.current;
    const threshold = 100; // pixels from bottom
    const isNearBottom = 
      container.scrollHeight - container.scrollTop - container.clientHeight < threshold;
    shouldAutoScrollRef.current = isNearBottom;
    return isNearBottom;
  };

  // Handle scroll events to detect user scrolling up
  const handleScroll = () => {
    checkIfNearBottom();
  };

  // Auto-scroll only when new messages are added (not on every update)
  useEffect(() => {
    const currentLength = messages.length;
    const previousLength = previousMessagesLengthRef.current;
    
    // Only auto-scroll if:
    // 1. New message was added (length increased)
    // 2. User is near the bottom
    if (currentLength > previousLength && checkIfNearBottom()) {
      scrollToBottom(true);
    }
    
    previousMessagesLengthRef.current = currentLength;
  }, [messages.length]); // Only depend on length, not full messages array

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setCurrentTool(null);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: input,
          sessionId: sessionId.current,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API error: ${response.status} ${errorText}`);
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantMessage = '';
      let messageId = (Date.now() + 1).toString();
      let toolCalls: Array<{ name: string; args: any; result?: any }> = [];
      let buffer = '';

      // Create empty assistant message immediately to show loading state
      setMessages(prev => [...prev, {
        id: messageId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
      }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          // Process any remaining buffer
          if (buffer.trim()) {
            const lines = buffer.split('\n');
            for (const line of lines) {
              if (line.trim() && line.startsWith('data: ')) {
                const data = line.slice(6).trim();
                if (data && data !== '[DONE]') {
                  try {
                    const event = JSON.parse(data);
                    if (event.type === 'content') {
                      assistantMessage += event.content;
                    }
                  } catch (e) {
                    // Ignore parse errors
                  }
                }
              }
            }
          }
          // Final update with all accumulated content
          if (assistantMessage) {
            setMessages(prev => prev.map(msg =>
              msg.id === messageId
                ? { ...msg, content: assistantMessage }
                : msg
            ));
          }
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        // Keep the last incomplete line in buffer
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim();
            if (data === '[DONE]') {
              continue;
            }

            try {
              const event = JSON.parse(data);
              
                  if (event.type === 'content') {
                    assistantMessage += event.content;
                    
                    // Update the message with accumulated content
                    setMessages(prev => prev.map(msg =>
                      msg.id === messageId
                        ? { ...msg, content: assistantMessage }
                        : msg
                    ));
                    
                    // Auto-scroll during streaming if user is near bottom
                    if (shouldAutoScrollRef.current) {
                      setTimeout(() => scrollToBottom(true), 50);
                    }
                  } else if (event.type === 'tool_call') {
                setCurrentTool(event.tool);
                toolCalls.push({ name: event.tool, args: event.args });
              } else if (event.type === 'tool_result') {
                const toolCall = toolCalls.find(tc => tc.name === event.tool);
                if (toolCall) {
                  toolCall.result = event.result;
                  
                  // Check if this is an account plan update or retrieval
                  if (event.tool === 'get_account_plan' || event.tool === 'update_account_plan') {
                    // Store account plan to show in message
                    if (event.tool === 'get_account_plan' || 
                        (event.result && Object.keys(event.result).length > 2)) {
                      setCurrentAccountPlan(event.result);
                      // Also attach to the current message
                      setMessages(prev => prev.map(msg =>
                        msg.id === messageId
                          ? { ...msg, accountPlan: event.result }
                          : msg
                      ));
                    }
                  }
                }
                setCurrentTool(null);
              } else if (event.type === 'error') {
                console.error('Stream error:', event.error);
                setMessages(prev => [...prev, {
                  id: `error-${Date.now()}`,
                  role: 'assistant',
                  content: `Error: ${event.error}`,
                  timestamp: new Date(),
                }]);
              }
            } catch (e) {
              // Skip invalid JSON, but log for debugging
              if (process.env.NODE_ENV === 'development') {
                console.warn('Failed to parse SSE event:', line, e);
              }
            }
          }
        }
      }

      // Finalize assistant message with tool calls
      if (toolCalls.length > 0) {
        setMessages(prev => prev.map(msg =>
          msg.id === messageId
            ? { 
                ...msg, 
                tool_calls: toolCalls.map(tc => ({
                  name: tc.name,
                  arguments: tc.args,
                  result: tc.result,
                }))
              }
            : msg
        ));
      }
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: `Sorry, I encountered an error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
      setCurrentTool(null);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    setMessages([]);
    setCurrentAccountPlan(null);
    sessionId.current = `session-${Date.now()}`;
  };

  return (
    <div className="relative bg-white overflow-hidden w-full h-full flex flex-col">
      {/* Background Decoration - Full Coverage */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <img 
          src={imgBackground} 
          alt="" 
          className="w-full h-full object-cover"
        />
      </div>

      {/* Empty State - Logo, Heading and Title */}
      {messages.length === 0 && (
        <div className="absolute content-stretch flex flex-col gap-[48px] items-center left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[409px] z-10">
          <h1 className="font-normal leading-[normal] text-[#160211] text-[24px] text-center">
            Company Research Assistant
          </h1>
          <div className="h-[37.828px] relative shrink-0 w-[36px]">
            <img src={imgLogo} alt="Logo" className="block max-w-none size-full" />
          </div>
          <p className="font-normal leading-[normal] min-w-full relative shrink-0 text-[#160211] text-[24px] text-center w-[min-content] whitespace-pre-wrap">
            Ask our AI anything
          </p>
        </div>
      )}

      {/* Messages Container - Scrollable with proper bottom padding for input */}
      <div 
        ref={messagesContainerRef}
        className="relative flex-1 overflow-y-auto z-10" 
        style={{ paddingBottom: '80px', paddingTop: '60px' }}
        onScroll={handleScroll}
      >
        <div className="min-h-full flex flex-col justify-start pt-[447px]">
          {messages.map((message, index) => {
            const isUser = message.role === 'user';
            return (
              <div
                key={message.id}
                className={`content-stretch flex flex-col items-center mb-6 w-full px-4 ${
                  isUser ? 'items-end' : 'items-start'
                }`}
              >
                <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[600px] w-full`}>
                <MessageBubble message={message} />
                </div>
                {!isUser && message.accountPlan && (
                  <div className="mt-[10px] w-full max-w-[600px]">
                    <AccountPlanView 
                      plan={message.accountPlan} 
                      editable={true}
                      onUpdate={async (updates) => {
                        // Update account plan via chat API
                        try {
                          const sectionName = Object.keys(updates)[0];
                          const sectionValue = updates[sectionName as keyof typeof updates];
                          const updateText = typeof sectionValue === 'string' 
                            ? sectionValue 
                            : JSON.stringify(sectionValue);
                          
                          const updateMessage = `Update the ${sectionName.replace(/_/g, ' ')} section for ${message.accountPlan!.company_id} to: ${updateText}`;
                          
                          // Send update via chat
                          const response = await fetch('/api/chat', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                              message: updateMessage,
                              sessionId: sessionId.current,
                            }),
                          });
                          
                          if (response.ok && response.body) {
                            // Stream the response
                            const reader = response.body.getReader();
                            const decoder = new TextDecoder();
                            let updateResponse = '';
                            let updateMessageId = Date.now().toString();
                            
                            // Add user message
                            setMessages(prev => [...prev, {
                              id: updateMessageId,
                              role: 'user',
                              content: updateMessage,
                              timestamp: new Date(),
                            }]);
                            
                            while (true) {
                              const { done, value } = await reader.read();
                              if (done) break;
                              
                              const chunk = decoder.decode(value, { stream: true });
                              const lines = chunk.split('\n');
                              
                              for (const line of lines) {
                                if (line.startsWith('data: ')) {
                                  const data = line.slice(6).trim();
                                  if (data === '[DONE]') continue;
                                  
                                  try {
                                    const event = JSON.parse(data);
                                    if (event.type === 'content') {
                                      updateResponse += event.content;
                                      setMessages(prev => {
                                        const lastMsg = prev[prev.length - 1];
                                        if (lastMsg && lastMsg.role === 'assistant' && lastMsg.id === `update-${updateMessageId}`) {
                                          return prev.map(msg =>
                                            msg.id === `update-${updateMessageId}`
                                              ? { ...msg, content: updateResponse }
                                              : msg
                                          );
                                        } else {
                                          return [...prev, {
                                            id: `update-${updateMessageId}`,
                                            role: 'assistant',
                                            content: updateResponse,
                                            timestamp: new Date(),
                                          }];
                                        }
                                      });
                                    } else if (event.type === 'tool_result' && event.tool === 'update_account_plan') {
                                      // Update the account plan in the original message
                                      setMessages(prev => prev.map(msg =>
                                        msg.accountPlan && msg.accountPlan.company_id === message.accountPlan!.company_id
                                          ? { ...msg, accountPlan: event.result }
                                          : msg
                                      ));
                                    }
                                  } catch (e) {
                                    // Skip invalid JSON
                                  }
                                }
                              }
                            }
                          }
                        } catch (error) {
                          console.error('Error updating account plan:', error);
                        }
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}

          {/* Loading States */}
          {isLoading && currentTool && (
            <div className="content-stretch flex flex-col items-center mb-6 w-full px-4">
              <div className="flex flex-col items-start max-w-[600px] w-full">
              <p className="font-medium h-[16px] leading-[normal] relative shrink-0 text-[11px] text-[rgba(0,0,0,0.6)] uppercase w-full whitespace-pre-wrap">
                Our AI
              </p>
              <ResearchStatus status={`Using ${currentTool}...`} tool={currentTool} />
              </div>
            </div>
          )}

          {isLoading && !currentTool && (
            <div className="content-stretch flex flex-col items-center mb-6 w-full px-4">
              <div className="flex flex-col items-start max-w-[600px] w-full">
              <p className="font-medium h-[16px] leading-[normal] relative shrink-0 text-[11px] text-[rgba(0,0,0,0.6)] uppercase w-full whitespace-pre-wrap">
                Our AI
              </p>
              <div className="bg-[rgba(255,255,255,0.5)] border border-solid border-white box-border content-stretch flex gap-[10px] items-center justify-center p-[10px] relative rounded-[8px] shrink-0 w-full">
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-[#160211] border-t-transparent"></div>
                  <span className="text-[14px] text-[#160211]">Thinking...</span>
                </div>
              </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>


      {/* Input Field - Fixed at bottom, centered */}
      <div className="absolute bg-white border border-[rgba(22,2,17,0.3)] border-solid box-border content-stretch flex items-center justify-between left-1/2 -translate-x-1/2 p-[10px] rounded-[8px] bottom-[20px] w-[883px] max-w-[90%] z-20 pointer-events-auto">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Ask me anything about your projects"
          className="font-normal leading-[normal] relative shrink-0 text-[#56637e] text-[14px] flex-1 whitespace-pre-wrap bg-transparent border-none outline-none"
          disabled={isLoading}
        />
        <button
          onClick={handleSend}
          disabled={isLoading || !input.trim()}
          className="overflow-clip relative shrink-0 size-[36px] disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-80 transition-opacity"
        >
          <div className="absolute inset-[1.56%_2.2%_1.52%_0.87%]">
            <img src={imgVector} alt="Send" className="block max-w-none size-full" />
          </div>
        </button>
      </div>
    </div>
  );
}

