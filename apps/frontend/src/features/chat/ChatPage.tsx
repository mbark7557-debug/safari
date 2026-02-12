import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, Loader2, MessageSquare, HelpCircle, ArrowLeft, MoreVertical, Phone, Video, LogOut } from 'lucide-react';
import { ChatMessage } from '../../types';
import { generateResponse, getLastContext } from '../../services/geminiService';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../i18n';

export const ChatView: React.FC = () => {
  const { logout, user: currentUser, refreshUser } = useAuth();
  const { t } = useLanguage();

  // Refresh user data (especially wallet) when entering chat
  useEffect(() => {
    refreshUser();
  }, []);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: t('chatAssistant.welcomeMessage'),
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (textOverride?: string) => {
    const textToSend = textOverride || input;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: textToSend.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const responseText = await generateResponse(userMsg.text, messages, currentUser);

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (error) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: t('chatAssistant.errorMessage'),
        timestamp: new Date(),
        isError: true
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  const SUGGESTED_QUESTIONS = [
    t('chatAssistant.howToBook'),
    t('chatAssistant.ticketPrices'),
    t('chatAssistant.cancellationPolicy'),
    t('chatAssistant.paymentMethods')
  ];

  console.log('ChatView Mounted');
  return (
    <div className="flex flex-col h-[calc(100vh-100px)] max-w-4xl mx-auto relative bg-white sm:rounded-[40px] sm:shadow-2xl sm:shadow-purple-100/50 sm:border sm:border-gray-100 overflow-hidden animate-fade-in my-4">
      {/* Chat Header */}
      <div className="bg-gray-50 px-6 py-4 flex items-center justify-between border-b border-gray-200">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="bg-primary p-3 rounded-2xl shadow-lg">
              <Sparkles size={20} className="text-white" />
            </div>
            <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-green-500 border-[3px] border-white rounded-full"></span>
          </div>
          <div>
            <h2 className="font-black text-gray-900 text-lg leading-tight">{t('chatAssistant.title')}</h2>
            <p className="text-xs text-gray-500 font-bold flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
              {t('chatAssistant.availableNow')}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button className="p-2 bg-white border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors"><Phone size={20} /></button>
          <button className="p-2 bg-white border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors"><Video size={20} /></button>
          <button
            onClick={() => alert(`User: ${currentUser?.full_name || 'Guest'} (${currentUser?.wallet_balance || 0})\n\nAI Context:\n` + getLastContext())}
            className="p-2 bg-purple-50 border border-purple-100 rounded-xl text-purple-600 hover:bg-purple-100 transition-colors"
            title={t('chatAssistant.debugTitle')}
          >
            <Bot size={20} />
          </button>
          <button onClick={logout} className="p-2 bg-red-50 border border-red-100 rounded-xl text-red-500 hover:bg-red-100 transition-colors" title={t('auth.logout')}><LogOut size={20} className="rtl:rotate-180" /></button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth bg-gray-50/50 relative">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#4f46e5 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

        <div className="text-center py-4">
          <span className="text-[10px] font-black text-gray-400 bg-white border border-gray-100 px-4 py-1.5 rounded-full shadow-sm uppercase tracking-widest">{t('chatAssistant.conversationStart')}</span>
        </div>

        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-slide-up`} style={{ animationDelay: `${idx * 50}ms` }}>
              <div className={`flex max-w-[85%] sm:max-w-[75%] ${isUser ? 'flex-row-reverse' : 'flex-row'} items-end gap-3`}>

                {/* Avatar */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm mb-1 transition-transform hover:scale-110 ${isUser ? 'bg-purple-100' : 'bg-white border border-gray-100'}`}>
                  {isUser ? <User size={14} className="text-purple-600" /> : <Bot size={16} className="text-primary" />}
                </div>

                {/* Bubble */}
                <div
                  className={`p-4 sm:p-5 rounded-[24px] text-sm leading-relaxed shadow-sm font-medium relative group transition-all duration-300 hover:shadow-md ${isUser
                    ? 'bg-gradient-to-br from-primary to-purple-600 text-white rounded-br-none shadow-purple-200'
                    : msg.isError
                      ? 'bg-red-50 text-red-600 border border-red-100 rounded-bl-none'
                      : 'bg-white text-gray-700 border border-gray-100 rounded-bl-none'
                    }`}
                >
                  {msg.text}
                  <span className={`text-[9px] absolute -bottom-5 ${isUser ? 'left-2 text-gray-400' : 'right-2 text-gray-400'} font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap`}>
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex justify-start w-full animate-pulse">
            <div className="flex items-center gap-3 mr-11 bg-white px-5 py-4 rounded-[24px] rounded-bl-none shadow-sm border border-gray-100">
              <div className="flex gap-1.5">
                <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></span>
                <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
              </div>
            </div>
          </div>
        )}

        {/* Suggested Questions (Only show if last message is from bot and not loading) */}
        {!isLoading && messages[messages.length - 1].role === 'model' && (
          <div className="flex flex-wrap gap-2 mr-11 animate-fade-in">
            {SUGGESTED_QUESTIONS.map((q, i) => (
              <button
                key={i}
                onClick={() => handleSend(q)}
                className="text-xs font-bold text-primary bg-white hover:bg-purple-50 border border-purple-50 px-4 py-2.5 rounded-xl transition-all hover:-translate-y-0.5 shadow-sm flex items-center gap-1.5"
              >
                <HelpCircle size={14} />
                {q}
              </button>
            ))}
          </div>
        )}

        <div ref={messagesEndRef} className="h-4" />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-gray-100 z-20">
        <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-[28px] border border-gray-200 focus-within:border-primary focus-within:bg-white focus-within:shadow-lg focus-within:shadow-purple-100/50 transition-all duration-300 group">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('chatAssistant.placeholder')}
            className="flex-1 bg-transparent outline-none text-sm py-3 px-5 text-right font-bold text-gray-800 placeholder:text-gray-400"
            dir="rtl"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className={`w-12 h-12 rounded-full transition-all duration-300 flex items-center justify-center shadow-sm ${input.trim() && !isLoading
              ? 'bg-primary text-white shadow-purple-200 hover:scale-110 active:scale-95 rotate-0'
              : 'bg-gray-200 text-gray-400 rotate-90'
              }`}
          >
            {isLoading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} className="rotate-180 ml-1" />}
          </button>
        </div>
      </div>
    </div>
  );
};
