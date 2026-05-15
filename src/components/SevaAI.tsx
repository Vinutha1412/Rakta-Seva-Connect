import { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { MessageCircle, X, Send, Sparkles, Languages, Bot, Loader2, Mic, MicOff } from 'lucide-react';
import { clsx } from 'clsx';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';

// Lazy initialization helper for Gemini AI
let aiInstance: GoogleGenAI | null = null;
function getAiClient() {
  if (!aiInstance) {
    // Accessing through Vite's define replacement
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY is not defined. AI features will not work.");
      return null;
    }
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' }
];

const WELCOME_MESSAGES: Record<string, string> = {
  en: "Hello! I am Seva AI. I can help you register as a donor or answer questions about blood donation. Which language do you prefer?",
  hi: "नमस्ते! मैं सेवा एआई हूँ। मैं आपको दाता के रूप में पंजीकरण करने में मदद कर सकता हूँ या रक्तदान के बारे में सवालों के जवाब दे सकता हूँ। आप कौन सी भाषा पसंद करते हैं?",
  kn: "ನಮಸ್ಕಾರ! ನಾನು ಸೇವಾ ಎಐ. ನೀವು ದಾನಿಯಾಗಿ ನೋಂದಾಯಿಸಲು ಅಥವಾ ರಕ್ತದಾನದ ಬಗ್ಗೆ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಲು ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ. ನೀವು ಯಾವ ಭಾಷೆಯನ್ನು ಬಯಸುತ್ತೀರಿ?",
  te: "నమస్కారం! నేను సేవా ఏఐ. మీరు రక్తదాతగా నమోదు చేసుకోవడానికి లేదా రక్తదానం గురించి ప్రశ్నలకు సమాధానం ఇవ్వడానికి నేను సహాయపడతాను. మీరు ఏ భాషను ఇష్టపడతారు?",
  ta: "வணக்கம்! நான் சேவா ஏஐ. நீங்கள் ஒரு கொடையாளராக பதிவு செய்ய அல்லது இரத்த தானம் பற்றிய கேள்விகளுக்கான பதில்களைப் பெற நான் உங்களுக்கு உதவ முடியும். நீங்கள் எந்த மொழியை விரும்புகிறீர்கள்?"
};

const SWITCH_MESSAGES: Record<string, string> = {
  en: "Switching language to English.",
  hi: "भाषा बदलकर हिंदी कर दी गई है।",
  kn: "ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗುತ್ತಿದೆ.",
  te: "భాషను తెలుగులోకి మారుస్తున్నాము.",
  ta: "மொழி தமிழுக்கு மாற்றப்படுகிறது."
};

export default function SevaAI() {
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState(() => localStorage.getItem('seva_ai_lang') || 'en');
  const [messages, setMessages] = useState<Message[]>(() => [
    { role: 'assistant', content: WELCOME_MESSAGES[localStorage.getItem('seva_ai_lang') || 'en'] }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Persist language preference
  useEffect(() => {
    localStorage.setItem('seva_ai_lang', language);
  }, [language]);

  // Update welcome message when language changes if no conversation has started
  useEffect(() => {
    if (messages.length === 1 && messages[0].role === 'assistant') {
      setMessages([{ role: 'assistant', content: WELCOME_MESSAGES[language] }]);
    } else if (isOpen && messages.length > 1) {
      // Announce language switch in the NEW language
      const switchMsg = SWITCH_MESSAGES[language];
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: switchMsg
      }]);
      speak(switchMsg);
    }
  }, [language]);

  // Speech Recognition Setup
  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Voice recognition not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language === 'en' ? 'en-US' : language === 'hi' ? 'hi-IN' : language === 'kn' ? 'kn-IN' : language === 'te' ? 'te-IN' : 'ta-IN';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      // Auto-send if voice input is significant
      if (transcript.length > 2) {
        handleVoiceSubmit(transcript);
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognition.start();
  };

  const speak = (text: string) => {
    if (!voiceEnabled) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Map internal codes to BCP 47 tags for SpeechSynthesis
    const langMap: Record<string, string> = {
      'en': 'en-US',
      'hi': 'hi-IN',
      'kn': 'kn-IN',
      'te': 'te-IN',
      'ta': 'ta-IN'
    };
    utterance.lang = langMap[language] || 'en-US';
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    await processMessage(input.trim());
  };

  const handleVoiceSubmit = async (text: string) => {
    if (loading) return;
    await processMessage(text);
  };

  const processMessage = async (userMessage: string) => {
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setInput('');
    setLoading(true);

    try {
      const ai = getAiClient();
      if (!ai) {
        throw new Error("AI Assistant is not configured. Please set your GEMINI_API_KEY.");
      }
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          { role: 'user', parts: [{ text: `System Instruction: You are Seva AI, a helpful assistant for "Rakta Seva Connect", a real-time blood donation app. 
          Respond in the language specified: ${LANGUAGES.find(l => l.code === language)?.name}. 
          IMPORTANT: You MUST write your entire response only in ${LANGUAGES.find(l => l.code === language)?.nativeName}.
          Keep responses concise, urgent, and compassionate. 
          If a user asks about the 90-day rule, explain that they must wait 3 months between donations for their safety.
          If they ask about registration, tell them to visit the Profile section and provide their blood group and location.
          Current User Message: ${userMessage}` }] }
        ]
      });

      const aiResponse = response.text || "I'm sorry, I couldn't process that. Please try again.";
      setMessages(prev => [...prev, { role: 'assistant', content: aiResponse }]);
      speak(aiResponse);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'assistant', content: 'Connection error. Please try again soon.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-24 right-6 z-[60] md:bottom-6">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="mb-4 w-80 md:w-96 bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col h-[500px]"
          >
            {/* Header */}
            <div className="bg-slate-900 p-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-red-600 p-2 rounded-xl">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm uppercase tracking-widest">Seva AI</h3>
                  <div className="flex items-center gap-1">
                    <div className={clsx("w-1.5 h-1.5 rounded-full", isSpeaking ? "bg-red-500 animate-ping" : "bg-green-500 animate-pulse")}></div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      {isSpeaking ? 'Speaking...' : 'Online Assistant'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setVoiceEnabled(!voiceEnabled)}
                  className={clsx("p-2 rounded-lg transition-colors", voiceEnabled ? "text-red-500 bg-white/10" : "text-slate-400")}
                  title={voiceEnabled ? "Voice Enabled" : "Voice Disabled"}
                >
                   {voiceEnabled ? <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity }}><Languages className="w-4 h-4" /></motion.div> : <Languages className="w-4 h-4" />}
                </button>
                <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white transition-colors p-2">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Language Selector */}
            <div className="bg-slate-50 border-b border-slate-100 p-2 flex gap-2 overflow-x-auto no-scrollbar">
              <Languages className="w-4 h-4 text-slate-400 shrink-0 ml-2 mt-1" />
              {LANGUAGES.map(l => (
                <button
                  key={l.code}
                  onClick={() => setLanguage(l.code)}
                  className={clsx(
                    "whitespace-nowrap px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider transition-all",
                    language === l.code ? "bg-red-600 text-white" : "text-slate-500 hover:bg-slate-100"
                  )}
                >
                  {l.nativeName}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
              {messages.map((m, i) => (
                <div key={i} className={clsx("flex", m.role === 'user' ? "justify-end" : "justify-start")}>
                  <div className={clsx(
                    "max-w-[85%] p-4 rounded-2xl text-sm leading-relaxed",
                    m.role === 'user' ? "bg-red-600 text-white rounded-tr-none shadow-lg shadow-red-100" : "bg-slate-50 text-slate-700 rounded-tl-none border border-slate-100"
                  )}>
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-slate-50 p-4 rounded-2xl rounded-tl-none border border-slate-100 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-red-600" />
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Thinking...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-slate-100 bg-white">
              <div className="flex gap-2">
                <button
                  onClick={startListening}
                  disabled={loading || isListening}
                  className={clsx(
                    "p-3 rounded-xl transition-all shadow-sm flex items-center justify-center",
                    isListening ? "bg-red-600 text-white animate-pulse" : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                  )}
                >
                  {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                </button>
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleSend()}
                    placeholder={isListening ? "Listening..." : "Ask me anything..."}
                    className="w-full pl-4 pr-12 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 font-medium text-sm transition-all shadow-inner"
                  />
                  <button
                    onClick={handleSend}
                    disabled={!input.trim() || loading}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:bg-slate-200 transition-all"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {isListening && (
                <div className="mt-2 text-[10px] font-black text-red-600 uppercase tracking-widest text-center animate-pulse">
                  Speaking now...
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "w-16 h-16 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 relative group",
          isOpen ? "bg-slate-900 text-white" : "bg-red-600 text-white"
        )}
      >
        <Sparkles className={clsx("w-7 h-7", isOpen ? "scale-0 opacity-0 absolute" : "scale-100 opacity-100 transition-all")} />
        <MessageCircle className={clsx("w-7 h-7", isOpen ? "scale-100 opacity-100 transition-all" : "scale-0 opacity-0 absolute")} />
        <div className="absolute -top-1 -right-1 w-5 h-5 bg-slate-900 text-white text-[8px] font-black rounded-full flex items-center justify-center animate-pulse border-2 border-white">AI</div>
      </motion.button>
    </div>
  );
}
