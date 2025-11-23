import { NextRequest } from 'next/server';
import { aiClient } from '@/lib/ai-client';
import { conversationManager } from '@/lib/conversation';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const { message, sessionId } = await request.json();

    // Handle empty or whitespace-only messages
    if (!message || typeof message !== 'string' || !message.trim()) {
      return new Response(
        JSON.stringify({ error: 'Message is required and cannot be empty' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Trim the message
    const trimmedMessage = message.trim();

    const session = sessionId || 'default';
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        let toolCalls: Array<{ name: string; args: any; result?: any }> = [];

        try {
          // Add user message to conversation
          conversationManager.addMessage(session, {
            id: Date.now().toString(),
            role: 'user',
            content: trimmedMessage,
            timestamp: new Date(),
          });

          // Stream AI response
          for await (const chunk of aiClient.chat(
            trimmedMessage,
            (toolName, args) => {
              // Tool call started
              toolCalls.push({ name: toolName, args });
              const event = JSON.stringify({
                type: 'tool_call',
                tool: toolName,
                args,
              }) + '\n';
              controller.enqueue(encoder.encode(`data: ${event}\n\n`));
            },
            (toolName, result) => {
              // Tool call completed
              const toolCall = toolCalls.find(tc => tc.name === toolName);
              if (toolCall) {
                toolCall.result = result;
              }
              const event = JSON.stringify({
                type: 'tool_result',
                tool: toolName,
                result,
              }) + '\n';
              controller.enqueue(encoder.encode(`data: ${event}\n\n`));
            }
          )) {
            const event = JSON.stringify({
              type: 'content',
              content: chunk,
            }) + '\n';
            controller.enqueue(encoder.encode(`data: ${event}\n\n`));
          }

          // Send completion
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          const event = JSON.stringify({
            type: 'error',
            error: errorMessage,
          }) + '\n';
          controller.enqueue(encoder.encode(`data: ${event}\n\n`));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response(
      JSON.stringify({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

