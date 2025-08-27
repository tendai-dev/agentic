import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useWebSocket } from '@/hooks/use-websocket';
import { useQuery } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import type { ChatMessage } from '@shared/schema';

interface ChatInterfaceProps {
  userId: string;
}

export default function ChatInterface({ userId }: ChatInterfaceProps) {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const { isConnected, lastMessage, sendMessage } = useWebSocket(userId);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load initial chat history
  const { data: chatHistory } = useQuery({
    queryKey: ['/api/chat', userId],
    enabled: !!userId,
  });

  useEffect(() => {
    if (chatHistory && Array.isArray(chatHistory)) {
      setMessages([...chatHistory].reverse()); // Reverse since we order by desc in backend
    }
  }, [chatHistory]);

  // Handle real-time messages
  useEffect(() => {
    if (lastMessage?.type === 'chat_response' && lastMessage.message) {
      setMessages(prev => [...prev, lastMessage.message]);
    }
  }, [lastMessage]);

  // Auto-scroll to bottom with smooth behavior
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const clearChat = () => {
    setMessages([]);
  };

  const handleQuickAction = (actionText: string) => {
    setMessage(actionText);
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      userId,
      message: actionText,
      isUser: true,
      createdAt: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);
    sendMessage(actionText);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    // Add user message optimistically
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      userId,
      message: message.trim(),
      isUser: true,
      createdAt: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    sendMessage(message.trim());
    setMessage('');
  };

  return (
    <div className="bg-card rounded-2xl border border-border p-6 h-fit" data-testid="chat-interface">
      <div className="flex items-center space-x-3 mb-6">
        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
          <i className="fas fa-robot text-primary"></i>
        </div>
        <div className="flex-1">
          <h3 className="font-semibold">AI Assistant</h3>
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className="text-xs text-muted-foreground">
              {isConnected ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={clearChat}
          className="h-8 w-8 p-0"
          data-testid="button-clear-chat"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="h-96 mb-4" ref={scrollAreaRef} data-testid="chat-messages">
        <div className="space-y-4">
          {messages.length === 0 && (
            <div className="chat-bubble-ai p-3 rounded-lg">
              <p className="text-sm">
                Hi! I'm your AI booking assistant. I can help you set up bookings, check availability, and answer questions about tennis courts. What would you like to do?
              </p>
            </div>
          )}
          
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`${
                msg.isUser
                  ? 'chat-bubble-user p-3 rounded-lg text-primary-foreground ml-8'
                  : 'chat-bubble-ai p-3 rounded-lg'
              }`}
              data-testid={`chat-message-${msg.isUser ? 'user' : 'ai'}-${msg.id}`}
            >
              <div className="text-sm whitespace-pre-wrap">{msg.message}</div>
              
              {/* Add comprehensive action buttons for AI messages */}
              {!msg.isUser && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickAction('Show me today\'s bookings with player names')}
                    className="h-7 text-xs"
                    data-testid="button-show-bookings"
                  >
                    📋 Show Bookings
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickAction('What slots are available tomorrow?')}
                    className="h-7 text-xs"
                    data-testid="button-check-availability"
                  >
                    🕐 Check Availability
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickAction('Set up automated booking for Court 4 at 19:00')}
                    className="h-7 text-xs"
                    data-testid="button-setup-booking"
                  >
                    🎾 Setup Booking
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickAction('What\'s my name from the dashboard?')}
                    className="h-7 text-xs"
                    data-testid="button-my-profile"
                  >
                    👤 My Profile
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickAction('Cancel my existing bookings')}
                    className="h-7 text-xs"
                    data-testid="button-cancel-booking"
                  >
                    ❌ Cancel Booking
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickAction('Update my booking preferences')}
                    className="h-7 text-xs"
                    data-testid="button-update-preferences"
                  >
                    ⚙️ Preferences
                  </Button>
                </div>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      <form onSubmit={handleSubmit} className="flex space-x-2">
        <Input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ask me anything..."
          className="flex-1"
          disabled={!isConnected}
          data-testid="input-chat-message"
        />
        <Button 
          type="submit" 
          disabled={!isConnected || !message.trim()}
          data-testid="button-send-chat"
        >
          <i className="fas fa-paper-plane"></i>
        </Button>
      </form>
    </div>
  );
}
