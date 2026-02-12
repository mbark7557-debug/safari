import { StorageService } from "./storage";
import { ChatMessage } from "../types";
import { GoogleGenerativeAI } from "@google/generative-ai";

// Configuration
const XAI_API_KEY = import.meta.env.VITE_XAI_API_KEY;
const XAI_API_URL = "https://api.x.ai/v1/chat/completions";
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// Intent Types
type UserIntent = 'WALLET_BALANCE' | 'BOOK_TRIP' | 'LIST_TRIPS' | 'GENERAL_QUERY';

// 1. Intent Detection (The Brain)
const detectIntent = (text: string): UserIntent => {
  const normalized = text.toLowerCase();

  if (normalized.match(/(رصيد|محفظة|فلوس|قروش|حسابي|كم عندي)/)) {
    return 'WALLET_BALANCE';
  }

  if (normalized.match(/(حجز|احجز|داير امشي|مسافر|تذكرة)/)) {
    return 'BOOK_TRIP';
  }

  if (normalized.match(/(رحلات|مواعيد|بصات|سفريات|ماشي)/)) {
    return 'LIST_TRIPS';
  }

  return 'GENERAL_QUERY';
};

// 2. Context Builder (The Fetcher)
const buildSystemContext = async (intent: UserIntent, user: any): Promise<string> => {
  const now = new Date();
  const timeContext = now.toLocaleDateString('ar-EG', { weekday: 'long', hour: 'numeric', minute: 'numeric' });

  let specificData = "";

  // Strict Data Injection based on Intent
  switch (intent) {
    case 'WALLET_BALANCE':
      if (!user) return "المستخدم غير مسجل دخول.";
      specificData = `
      [بيانات حساسة - مؤكدة]
      - اسم المستخدم: ${user.full_name}
      - رصيد المحفظة الحالي: ${user.wallet_balance.toLocaleString()} جنيه سوداني.
      
      تعليمات: يجب أن تخبر المستخدم برصيده فوراً. لا تعتذر، لا تقل "لا أعرف". المعلومة أمامك.
      `;
      break;

    case 'LIST_TRIPS':
    case 'BOOK_TRIP':
      const trips = await StorageService.getTrips();
      const relevantTrips = trips.slice(0, 30); // Top 30 trips

      // Enrich with availability
      const enriched = await Promise.all(relevantTrips.map(async (t) => {
        const bookings = await StorageService.getBookingsForTrip(t.trip_id);
        const booked = bookings.flatMap(b => b.seats).length;
        return { ...t, available: (t.bus?.capacity || 45) - booked };
      }));

      specificData = `
      [قائمة الرحلات المتاحة]
      ${enriched.map(t =>
        `- رحلة ${t.trip_id}: من ${t.origin} لـ ${t.destination} | السعر: ${t.price} | الموعد: ${new Date(t.departure_time).toLocaleTimeString()} | متاح: ${t.available} مقعد`
      ).join('\n')}
      
      تعليمات: اقترح الرحلات المناسبة فقط. إذا لم تجد، قل "ماف رحلة".
      `;
      break;

    default:
      specificData = "هذا استفسار عام. جاوب بلهجة سودانية لطيفة.";
  }

  return `
    أنت "مساعد سفرك"، نظام ذكي لحجز البصات في السودان.
    الوقت الان: ${timeContext}
    
    ${specificData}

    القواعد العامة:
    1. اللهجة: سودانية عامية (يا زول، حبابك، أبشر).
    2. الاختصار: خير الكلام ما قل ودل.
    3. الصدق: لا تؤلف معلومات غير موجودة في السياق.
  `;
};

let lastContext = "";
export const getLastContext = () => lastContext;

// 3. API Caller (The Speaker)
export const generateResponse = async (prompt: string, history: ChatMessage[] = [], user?: any): Promise<string> => {
  try {
    // Step 1: Detect Intent
    const intent = detectIntent(prompt);
    console.log(`Detected Intent: ${intent}`);

    // Step 2: Build Context
    const systemPrompt = await buildSystemContext(intent, user);
    lastContext = `Intent: ${intent}\n\n${systemPrompt}`;

    // Step 3: Choose Provider (Grok Preferred, Gemini Fallback)

    // --- OPTION A: Grok (xAI) ---
    if (XAI_API_KEY) {
      console.log("Using Grok (xAI)...");
      const messages = [
        { role: "system", content: systemPrompt },
        ...history.map(m => ({ role: m.role === 'model' ? 'assistant' : 'user', content: m.text })),
        { role: "user", content: prompt }
      ];

      const response = await fetch(XAI_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${XAI_API_KEY}`
        },
        body: JSON.stringify({
          model: "grok-beta",
          messages: messages,
          temperature: 0.3,
          stream: false
        })
      });

      if (!response.ok) {
        const err = await response.text();
        console.error("Grok API Error:", err);
        throw new Error("معليش، الشبكة ضربت. حاول تاني.");
      }
      const data = await response.json();
      return data.choices[0]?.message?.content || "ما فهمت عليك.";
    }

    // --- OPTION B: Google Gemini (Fallback) ---
    if (GEMINI_API_KEY) {
      console.log("Using Gemini (Fallback)...");
      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

      const result = await model.generateContent({
        contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\nالمستخدم: ${prompt}` }] }],
        generationConfig: { temperature: 0.3 }
      });

      return result.response.text();
    }

    return "عذراً، لم يتم إعداد مفاتيح الذكاء الاصطناعي (API Keys).";

  } catch (error) {
    console.error("AI Service Error:", error);
    return "حصل خطأ فني بسيط، جرب تاني.";
  }
};
