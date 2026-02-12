import { Request, Response } from 'express';
// import Groq from 'groq-sdk'; // Replaced with OpenRouter
import { env } from '../config/env';
import { SAFARAK_SYSTEM_PROMPT, OUT_OF_SCOPE_PATTERNS, REFUSAL_RESPONSES } from '../config/aiPrompts';
import prisma from '../lib/prisma';

/**
 * Check if a message is out of scope for the Safarak assistant
 * Uses pattern matching for common off-topic queries
 */
const isOutOfScope = (message: string): boolean => {
    const lowerMessage = message.toLowerCase();

    // Check against out-of-scope patterns
    for (const pattern of OUT_OF_SCOPE_PATTERNS) {
        if (pattern.test(message)) {
            return true;
        }
    }

    // Additional heuristics for general knowledge questions
    const generalKnowledgeIndicators = [
        'من هو', 'ما هو', 'ما هي', 'كم عدد', 'متى', 'أين', 'لماذا', 'كيف يعمل',
        'عرف لي', 'اشرح لي', 'فسر لي'
    ];

    // Check if it's a general knowledge question NOT related to the app
    const appKeywords = [
        'حجز', 'رحلة', 'رحلات', 'تذكرة', 'تذاكر', 'باص', 'مقعد', 'وكالة',
        'دفع', 'بنكك', 'كاش', 'التطبيق', 'سفرك', 'حسابي', 'محفظة',
        'بورتسودان', 'الخرطوم', 'بحري', 'أم درمان', 'كسلا', 'مدني', 'عطبرة',
        'booking', 'trip', 'bus', 'seat', 'ticket', 'payment', 'app', 'safarak'
    ];

    // If message contains general knowledge indicators but NO app keywords, likely out of scope
    const hasGeneralIndicator = generalKnowledgeIndicators.some(ind => message.includes(ind));
    const hasAppKeyword = appKeywords.some(kw => lowerMessage.includes(kw.toLowerCase()));

    // ALLOW greetings explicitly
    const greetings = ['مرحب', 'سلام', 'هلا', 'hi', 'hello', 'السلام عليكم', 'ازيكم', 'صباح الخير', 'مساء الخير'];
    const isGreeting = greetings.some(g => lowerMessage.includes(g));

    if (isGreeting && message.length < 20) {
        return false; // Allow greetings
    }

    if (hasGeneralIndicator && !hasAppKeyword) {
        // Check message length - very short messages with general indicators are suspicious
        if (message.length < 50) {
            return true;
        }
    }

    return false;
};

/**
 * Get a random refusal response in Sudanese Arabic
 */
const getRefusalResponse = (): string => {
    const randomIndex = Math.floor(Math.random() * REFUSAL_RESPONSES.length);
    return REFUSAL_RESPONSES[randomIndex];
};

export const handleChat = async (req: Request, res: Response) => {
    try {
        const { message, userContext, appContext } = req.body;

        // Input validation
        if (!message || typeof message !== 'string' || message.trim().length === 0) {
            return res.status(400).json({
                error: 'Message is required',
                reply: 'معليش، ما فهمت سؤالك. ممكن تكتب ليا تاني؟'
            });
        }

        // Check if message is out of scope BEFORE calling API
        if (isOutOfScope(message)) {
            console.log(`[Chat] Out-of-scope message detected: "${message.substring(0, 50)}..."`);
            return res.json({
                reply: getRefusalResponse(),
                model: 'guardrail',
                filtered: true
            });
        }

        const apiKey = env.OPENROUTER_API_KEY || env.GROQ_API_KEY || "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";

        if (!apiKey) {
            console.error('AI API Key missing in env (OpenRouter or Groq)');
            return res.status(500).json({
                error: 'AI API Key not configured',
                reply: 'عذراً، في مشكلة تقنية. جرب تاني بعد شوية.'
            });
        }

        // Fetch available agencies (Name only)
        const agencies = await prisma.agency.findMany({
            select: { name: true }
        });
        const agencyList = agencies.map((a: { name: string }) => `- ${a.name}`).join('\n');

        // Fetch upcoming trips (Next 24 hours, limit 15 for context efficiency)
        const upcomingTrips = await prisma.trip.findMany({
            where: {
                status: 'SCHEDULED',
                departureTime: {
                    gte: new Date(),
                    lte: new Date(Date.now() + 24 * 60 * 60 * 1000)
                }
            },
            take: 15,
            orderBy: { departureTime: 'asc' },
            include: {
                bus: {
                    include: {
                        agency: { select: { name: true } }
                    }
                }
            }
        });

        const tripsList = upcomingTrips.map((t: any) =>
            `- من ${t.origin} إلى ${t.destination} (${t.bus.agency.name}) الساعة ${t.departureTime.toLocaleTimeString('ar-SD', { hour: '2-digit', minute: '2-digit' })} - ${t.price} جنيه`
        ).join('\n');

        // Construct the final prompt with real-time data
        const finalSystemPrompt = `
${SAFARAK_SYSTEM_PROMPT}

---

# 📊 REAL-TIME DATA (بيانات حقيقية من النظام)

## الوكالات المتاحة:
${agencyList || "لا توجد وكالات مسجلة حالياً."}

## رحلات الـ 24 ساعة القادمة:
${tripsList || "لا توجد رحلات مجدولة في الـ 24 ساعة القادمة."}

*(استخدم البيانات أعلاه للإجابة على أسئلة مثل 'في رحلة لـ X؟'. إذا الرحلة موجودة، قول نعم وأعطي التفاصيل. إذا لا، اقترح البحث في التطبيق.)*

## سياق المستخدم الحالي:
- **الاسم:** ${userContext?.name || 'ضيف'}
- **الدور:** ${userContext?.role || 'مستخدم'}
- **الصفحة الحالية:** ${appContext?.page || 'الرئيسية'}
`;

        // Determine request details based on provider
        const apiUrl = "https://openrouter.ai/api/v1/chat/completions";
        // Using Llama 3 70B as standard, or similar
        const model = "meta-llama/llama-3.3-70b-instruct";

        console.log(`[Chat] Sending request to OpenRouter model: ${model}`);

        // Call AI API using fetch
        const response = await fetch(apiUrl, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "HTTP-Referer": "https://safarak.app",
                "X-Title": "Safarak App"
            },
            body: JSON.stringify({
                "model": model,
                "messages": [
                    { "role": "system", "content": finalSystemPrompt },
                    { "role": "user", "content": message }
                ],
                "temperature": 0.4,
                "max_tokens": 800
            })
        });

        if (!response.ok) {
            const errData = await response.text();
            console.error('AI API Error:', response.status, errData);
            throw new Error(`AI API responded with ${response.status}`);
        }

        const data = await response.json();
        const reply = data.choices[0]?.message?.content || "عذراً، لم أستطع فهم طلبك.";

        // Post-processing: Final check on AI response
        const suspiciousPatterns = [
            /عاصمة .+ هي/,
            /رئيس .+ هو/,
            /Python|JavaScript|React|Node/i,
            /الحرب العالمية/
        ];

        const replyIsOffTopic = suspiciousPatterns.some(p => p.test(reply));
        if (replyIsOffTopic) {
            console.log('[Chat] Post-processing caught off-topic response, overriding.');
            return res.json({
                reply: getRefusalResponse(),
                model: 'guardrail-post',
                filtered: true
            });
        }

        res.json({ reply, model: "openrouter-llama-3.3" });

    } catch (error: any) {
        console.error('Chat API Error:', error);
        res.status(500).json({
            error: 'Failed to generate response',
            reply: 'عذراً، حدث خطأ في الاتصال. الرجاء المحاولة مرة أخرى.',
            details: error.message
        });
    }
};
