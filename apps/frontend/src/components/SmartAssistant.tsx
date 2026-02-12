import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Bot, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { apiFetch } from '../services/api';

interface Message {
    id: string;
    text: string;
    sender: 'user' | 'ai';
    timestamp: Date;
}

export const SmartAssistant: React.FC = () => {
    const { user } = useAuth();
    const { isDark } = useTheme();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        {
            id: 'welcome',
            text: `حبابك عشرة يا ${user?.full_name.split(' ')[0] || 'زول'}! 👋\nأنا مساعدك الذكي من سفرك. كيف ممكن أساعدك في حجزك اليوم؟`,
            sender: 'ai',
            timestamp: new Date()
        }
    ]);
    const [inputText, setInputText] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOpen]);

    const handleSend = async () => {
        if (!inputText.trim()) return;

        const userMsg: Message = {
            id: Date.now().toString(),
            text: inputText,
            sender: 'user',
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMsg]);
        setInputText('');
        setIsTyping(true);

        try {
            const response = await apiFetch<{ reply: string }>('/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: userMsg.text,
                    userContext: {
                        name: user?.full_name,
                        role: user?.role
                    },
                    appContext: {
                        page: window.location.pathname
                    }
                })
            });

            const aiMsg: Message = {
                id: (Date.now() + 1).toString(),
                text: response.reply,
                sender: 'ai',
                timestamp: new Date()
            };

            setMessages(prev => [...prev, aiMsg]);
        } catch (error) {
            console.error('Chat error:', error);
            const errorMsg: Message = {
                id: (Date.now() + 1).toString(),
                text: 'عذراً، حدث خطأ في الاتصال. جرب تاني بعد شوية.',
                sender: 'ai',
                timestamp: new Date()
            };
            setMessages(prev => [...prev, errorMsg]);
        } finally {
            setIsTyping(false);
        }
    };

    // ألوان ثابتة
    const colors = {
        headerBg: 'linear-gradient(to right, #9333ea, #7c3aed, #4f46e5)',
        userMsgBg: 'linear-gradient(135deg, #9333ea, #4f46e5)',
        aiMsgBg: isDark ? '#334155' : '#ffffff',
        aiMsgBorder: isDark ? '#475569' : '#e2e8f0',
        aiMsgText: isDark ? '#f1f5f9' : '#1e293b',
        bodyBg: isDark ? '#1e293b' : '#f8fafc',
        inputBg: isDark ? '#334155' : '#f1f5f9',
        inputBorder: isDark ? '#475569' : '#d1d5db',
        inputText: isDark ? '#f1f5f9' : '#1e293b',
    };

    return (
        <>
            {/* Floating Action Button */}
            <motion.button
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsOpen(true)}
                className="fixed bottom-24 left-4 z-50 w-16 h-16 rounded-full shadow-2xl flex items-center justify-center border-2 border-purple-300"
                style={{ background: colors.headerBg }}
                aria-label="Open AI Assistant"
            >
                <div className="relative">
                    <Bot size={28} color="#ffffff" strokeWidth={2} />
                    <Sparkles
                        size={14}
                        className="absolute -top-2 -right-2 animate-pulse"
                        color="#fde047"
                        fill="#fde047"
                        strokeWidth={0}
                    />
                </div>
            </motion.button>

            {/* Chat Interface */}
            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* Backdrop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[9991]"
                            style={{ backgroundColor: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)' }}
                            onClick={() => setIsOpen(false)}
                        />

                        {/* Chat Window */}
                        <motion.div
                            initial={{ opacity: 0, y: 100, scale: 0.9 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 100, scale: 0.9 }}
                            className="fixed bottom-0 left-0 right-0 sm:bottom-24 sm:left-4 sm:right-auto sm:w-[400px] h-[80vh] sm:h-[600px] z-[9992] flex flex-col overflow-hidden"
                            style={{
                                backgroundColor: colors.bodyBg,
                                borderRadius: '32px 32px 0 0',
                                boxShadow: '0 -10px 40px rgba(0,0,0,0.2)',
                                border: `1px solid ${isDark ? '#475569' : '#e5e7eb'}`
                            }}
                        >
                            {/* ========== HEADER ========== */}
                            <div
                                className="flex justify-between items-center p-4"
                                style={{ background: colors.headerBg }}
                            >
                                <div className="flex items-center gap-3">
                                    <div
                                        className="w-10 h-10 rounded-full flex items-center justify-center"
                                        style={{ backgroundColor: 'rgba(255,255,255,0.3)', border: '2px solid rgba(255,255,255,0.5)' }}
                                    >
                                        <Bot size={22} color="#ffffff" strokeWidth={2.5} />
                                    </div>
                                    <div>
                                        <h3 style={{ color: '#ffffff', fontWeight: 900, fontSize: '18px', margin: 0 }}>مساعد سفرك</h3>
                                        <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '12px', margin: 0, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <span style={{ width: '8px', height: '8px', backgroundColor: '#4ade80', borderRadius: '50%' }}></span>
                                            متصل الآن
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="flex items-center justify-center"
                                    style={{
                                        width: '36px',
                                        height: '36px',
                                        backgroundColor: 'rgba(255,255,255,0.2)',
                                        border: '1px solid rgba(255,255,255,0.3)',
                                        borderRadius: '50%',
                                        cursor: 'pointer'
                                    }}
                                    aria-label="Close chat"
                                >
                                    <X size={20} color="#ffffff" strokeWidth={2.5} />
                                </button>
                            </div>

                            {/* ========== QUICK CHIPS ========== */}
                            {messages.length === 1 && (
                                <div
                                    className="flex gap-2 overflow-x-auto px-4 py-3"
                                    style={{
                                        backgroundColor: isDark ? '#334155' : '#faf5ff',
                                        borderBottom: `1px solid ${isDark ? '#475569' : '#e9d5ff'}`
                                    }}
                                >
                                    {['كيف أحجز رحلة؟', 'أسعار التذاكر', 'رحلات بورتسودان'].map((chip, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => setInputText(chip)}
                                            style={{
                                                whiteSpace: 'nowrap',
                                                padding: '8px 16px',
                                                backgroundColor: isDark ? '#475569' : '#ffffff',
                                                border: `2px solid ${isDark ? '#7c3aed' : '#c4b5fd'}`,
                                                borderRadius: '9999px',
                                                fontSize: '12px',
                                                fontWeight: 700,
                                                color: isDark ? '#c4b5fd' : '#7c3aed',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            {chip}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* ========== MESSAGES ========== */}
                            <div
                                className="flex-1 overflow-y-auto p-4"
                                style={{ backgroundColor: colors.bodyBg }}
                            >
                                {messages.map((msg) => (
                                    <div
                                        key={msg.id}
                                        style={{
                                            display: 'flex',
                                            justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                                            marginBottom: '16px'
                                        }}
                                    >
                                        <div
                                            style={{
                                                maxWidth: '80%',
                                                padding: '16px',
                                                borderRadius: msg.sender === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                                                background: msg.sender === 'user' ? colors.userMsgBg : colors.aiMsgBg,
                                                border: msg.sender === 'user' ? 'none' : `1px solid ${colors.aiMsgBorder}`,
                                                boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                                            }}
                                        >
                                            <p style={{
                                                margin: 0,
                                                fontSize: '14px',
                                                fontWeight: 600,
                                                lineHeight: 1.6,
                                                whiteSpace: 'pre-wrap',
                                                color: msg.sender === 'user' ? '#ffffff' : colors.aiMsgText
                                            }}>
                                                {msg.text}
                                            </p>
                                            <p style={{
                                                margin: '8px 0 0 0',
                                                fontSize: '10px',
                                                fontWeight: 500,
                                                color: msg.sender === 'user' ? 'rgba(255,255,255,0.7)' : (isDark ? '#94a3b8' : '#64748b')
                                            }}>
                                                {msg.timestamp.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                        </div>
                                    </div>
                                ))}

                                {/* Typing Indicator */}
                                {isTyping && (
                                    <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '16px' }}>
                                        <div style={{
                                            padding: '16px',
                                            borderRadius: '16px 16px 16px 4px',
                                            backgroundColor: colors.aiMsgBg,
                                            border: `1px solid ${colors.aiMsgBorder}`,
                                            display: 'flex',
                                            gap: '6px'
                                        }}>
                                            <span style={{ width: '10px', height: '10px', backgroundColor: '#9333ea', borderRadius: '50%', animation: 'bounce 1s infinite' }}></span>
                                            <span style={{ width: '10px', height: '10px', backgroundColor: '#9333ea', borderRadius: '50%', animation: 'bounce 1s infinite 0.15s' }}></span>
                                            <span style={{ width: '10px', height: '10px', backgroundColor: '#9333ea', borderRadius: '50%', animation: 'bounce 1s infinite 0.3s' }}></span>
                                        </div>
                                    </div>
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* ========== INPUT ========== */}
                            <div
                                className="p-4"
                                style={{
                                    backgroundColor: isDark ? '#1e293b' : '#ffffff',
                                    borderTop: `1px solid ${isDark ? '#475569' : '#e5e7eb'}`
                                }}
                            >
                                <div className="flex gap-3">
                                    <input
                                        type="text"
                                        value={inputText}
                                        onChange={(e) => setInputText(e.target.value)}
                                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                                        placeholder="اكتب سؤالك هنا..."
                                        disabled={isTyping}
                                        style={{
                                            flex: 1,
                                            padding: '12px 16px',
                                            borderRadius: '12px',
                                            border: `1px solid ${colors.inputBorder}`,
                                            backgroundColor: colors.inputBg,
                                            color: colors.inputText,
                                            fontSize: '14px',
                                            fontWeight: 600,
                                            outline: 'none'
                                        }}
                                    />
                                    <button
                                        onClick={handleSend}
                                        disabled={!inputText.trim() || isTyping}
                                        style={{
                                            padding: '12px',
                                            borderRadius: '12px',
                                            backgroundColor: '#9333ea',
                                            color: '#ffffff',
                                            border: 'none',
                                            cursor: inputText.trim() && !isTyping ? 'pointer' : 'not-allowed',
                                            opacity: inputText.trim() && !isTyping ? 1 : 0.5,
                                            boxShadow: '0 4px 12px rgba(147, 51, 234, 0.3)'
                                        }}
                                        aria-label="Send message"
                                    >
                                        <Send size={20} style={{ transform: 'scaleX(-1)' }} />
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </>
    );
};
