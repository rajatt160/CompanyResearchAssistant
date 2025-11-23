'use client';

import { ChatMessage } from '@/types';

interface MessageBubbleProps {
  message: ChatMessage;
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  
  // Remove JSON code blocks, tool_code blocks, and tool JSON from display
  // Also remove markdown formatting and any JSON-like structures
  let cleanContent = message.content
    // First remove code blocks (this handles the JSON inside them)
    .replace(/```json[\s\S]*?```/g, '') // Remove JSON code blocks
    .replace(/```tool_code[\s\S]*?```/g, '') // Remove tool_code blocks
    .replace(/```[\s\S]*?```/g, '') // Remove any other code blocks
    .replace(/\{[\s\S]*?"tool"[\s\S]*?\}/g, '') // Remove tool JSON objects
    // Remove any JSON-like objects (account plan structures)
    .replace(/\{[^{}]*"company_[^{}]*\}[^{}]*\}/g, '') // Remove JSON-like account plan objects
    .replace(/"[^"]*":\s*"[^"]*"/g, '') // Remove key-value pairs that look like JSON
    .replace(/\{[^{}]*\}/g, '') // Remove any remaining simple JSON objects
    // Remove markdown formatting
    .replace(/\*\*/g, '') // Remove bold markdown
    .replace(/\*/g, '') // Remove asterisks (used for bold/italic/bullets)
    .replace(/_/g, '') // Remove underscores (used for italics)
    .replace(/^[\*\-\+]\s+/gm, '') // Remove bullet points
    // Now clean up orphaned intro phrases that are left after removing code blocks
    // Only remove if the phrase is at the end or followed by whitespace/newline
    .replace(/Here's the account plan (?:data )?in JSON format(?: based on these limited findings)?:[\s\n]*$/gim, '')
    .replace(/Here's the account plan (?:data )?in JSON format:[\s\n]*/gi, '')
    .trim();
  
  // If content is empty after cleaning, show a simple message
  if (!cleanContent && !isUser) {
    cleanContent = 'Account plan has been generated and saved.';
  }
  
  return (
    <>
      <p className="font-medium h-[16px] leading-[normal] relative shrink-0 text-[11px] text-[rgba(0,0,0,0.6)] uppercase w-full whitespace-pre-wrap">
        {isUser ? 'Me' : 'Our AI'}
      </p>
      <div className="bg-[rgba(255,255,255,0.5)] border border-solid border-white box-border content-stretch flex gap-[10px] items-center justify-center p-[10px] relative rounded-[8px] shrink-0 w-full">
        {isUser ? (
          <p className="font-normal leading-[normal] relative shrink-0 text-[#160211] text-[14px]">
            {message.content}
          </p>
        ) : (
          <div className="flex-[1_0_0] font-normal leading-[0] min-h-px min-w-px relative shrink-0 text-[#160211] text-[14px]">
            <div className="leading-[normal] whitespace-pre-wrap break-words">
              {cleanContent || message.content}
            </div>
            {message.tool_calls && message.tool_calls.length > 0 && (
              <div className="mt-2 pt-2 border-t border-white border-opacity-20">
                <div className="text-[11px] text-[rgba(0,0,0,0.6)]">
                  Used tools: {message.tool_calls.map(tc => tc.name).join(', ')}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

