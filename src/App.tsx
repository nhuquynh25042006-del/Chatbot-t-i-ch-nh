/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  Bot, 
  User, 
  TrendingUp, 
  ShieldCheck, 
  PieChart, 
  Info,
  Sparkles,
  ChevronRight,
  RefreshCw,
  Calculator
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { chatWithAI, ChatMessage } from './services/geminiService';
import { calculateSavingInterest, calculateEMI } from './lib/finUtils';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  calcData?: any;
}

const QUICK_QUESTIONS = [
  "Làm sao để bắt đầu đầu tư chứng khoán?",
  "Cách quản lý chi tiêu cá nhân hiệu quả?",
  "Nên mua vàng hay gửi tiết kiệm lúc này?",
  "Tiền điện tử có phải là kênh đầu tư tốt?",
];

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Dạ chào Anh/Chị! Em là Chatbot tư vấn tài chính. Em có thể hỗ trợ Anh/Chị tính toán lãi suất, lập kế hoạch tiết kiệm hoặc tư vấn các phương án vay vốn nhanh gọn. Anh/Chị cần em hỗ trợ thông tin gì ạ?",
      timestamp: new Date(),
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

  const handleSend = async (text: string = input) => {
    if (!text.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const history: ChatMessage[] = messages.slice(1).map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      }));

      const aiResponse = await chatWithAI(history, text);

      // Parse calculation data if present
      let finalContent = aiResponse;
      let calcData = null;

      const match = aiResponse.match(/\[CALCULATION_DATA\]([\s\S]*?)\[\/CALCULATION_DATA\]/);
      if (match) {
        try {
          const rawJson = match[1].trim();
          const parsed = JSON.parse(rawJson);
          
          if (parsed.type === 'saving') {
            calcData = {
              ...parsed,
              visuals: calculateSavingInterest(parsed.params.amount, parsed.params.rate / 100, parsed.params.months)
            };
          } else if (parsed.type === 'loan') {
            calcData = {
              ...parsed,
              visuals: calculateEMI(parsed.params.amount, parsed.params.rate / 100, parsed.params.months)
            };
          }
          
          finalContent = aiResponse.replace(/\[CALCULATION_DATA\][\s\S]*?\[\/CALCULATION_DATA\]/, '').trim();
        } catch (e) {
          console.error("Failed to parse calculation data", e);
        }
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: finalContent,
        timestamp: new Date(),
        calcData
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderChart = (calc: any) => {
    if (!calc || !calc.visuals) return null;

    const data = calc.visuals.chartData;
    const isSaving = calc.type === 'saving';

    return (
      <div className="mt-4 p-4 bg-slate-900/50 border border-white/10 rounded-xl h-64">
        <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">
          {isSaving ? "Dự báo tích lũy" : "Dư nợ còn lại"}
        </p>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={isSaving ? "#10b981" : "#0ea5e9"} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={isSaving ? "#10b981" : "#0ea5e9"} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="month" stroke="#475569" fontSize={10} />
            <YAxis stroke="#475569" fontSize={10} tickFormatter={(val) => `${(val / 1000000).toFixed(1)}M`} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
              itemStyle={{ color: '#f8fafc', fontSize: '12px' }}
            />
            <Area 
              type="monotone" 
              dataKey={isSaving ? "amount" : "balance"} 
              stroke={isSaving ? "#10b981" : "#0ea5e9"} 
              fillOpacity={1} 
              fill="url(#colorValue)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-slate-950 p-6 gap-6 font-sans text-slate-200 overflow-hidden" 
         style={{ backgroundImage: 'radial-gradient(at 0% 0%, #1e293b 0, transparent 50%), radial-gradient(at 100% 100%, #0f172a 0, transparent 50%), radial-gradient(at 50% 50%, #0c4a6e 0, transparent 80%)' }}>
      
      {/* Sidebar: Financial Context */}
      <aside className="hidden md:flex w-72 flex-col gap-6">
        <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-sky-500 rounded-xl flex items-center justify-center shadow-lg shadow-sky-500/20">
            <TrendingUp className="text-white w-6 h-6" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">Chatbot tài chính</span>
        </div>

        <div className="flex-1 backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-6 overflow-hidden">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
              <PieChart size={14} className="text-sky-400" /> Portfolio Overview
            </h3>
            <div className="space-y-4 bg-white/5 border border-white/5 p-4 rounded-2xl backdrop-blur-md">
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Net Worth Estimate</p>
                  <p className="text-2xl font-bold text-white tabular-nums">$142,502.12</p>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-emerald-400 text-xs font-bold">+4.2%</span>
                  <span className="text-[8px] text-slate-500">24h Change</span>
                </div>
              </div>
              <div className="h-10 flex items-end gap-1">
                {[40, 60, 30, 85, 45, 70, 55, 90].map((h, i) => (
                  <div 
                    key={i} 
                    className={`w-full rounded-sm transition-all duration-500 ${i === 7 ? 'bg-sky-500 shadow-[0_0_10px_rgba(14,165,233,0.5)]' : 'bg-white/10'}`} 
                    style={{ height: `${h}%` }}
                  ></div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-2">
              <Calculator size={14} /> Câu hỏi đề xuất
            </h3>
            <div className="space-y-2 mb-8">
              {QUICK_QUESTIONS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(q)}
                  className="w-full text-left p-3 text-xs bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 hover:border-sky-500/30 transition-all text-slate-300"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="p-5 bg-sky-500/10 border border-sky-500/20 rounded-2xl">
              <h3 className="text-xs font-bold text-sky-400 uppercase mb-3 flex items-center gap-2">
                <Sparkles size={14} /> Cách "nuôi" chatbot
              </h3>
              <ul className="text-[10px] text-slate-400 space-y-2 leading-relaxed">
                <li>• <b>Đưa dữ liệu thật:</b> Cung cấp lãi suất và số tiền cụ thể để robot tính toán chính xác hơn.</li>
                <li>• <b>Phản hồi:</b> Nếu robot trả lời sai, hãy nhắc nhở: "Bạn tính sai rồi, lãi suất là X% mới đúng".</li>
                <li>• <b>Yêu cầu định dạng:</b> Bạn có thể bảo Chatbot: "Hãy kẻ bảng so sánh cho tôi".</li>
              </ul>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Chat Interface */}
      <main className="flex-1 flex flex-col gap-6">
        {/* Header */}
        <header className="h-20 backdrop-blur-2xl bg-white/5 border border-white/10 rounded-3xl px-8 flex items-center justify-between shadow-2xl shadow-black/20">
          <div className="flex flex-col">
            <h2 className="text-lg font-bold text-white tracking-tight">Chiến lược gia Tài chính</h2>
            <p className="text-[10px] text-slate-400 flex items-center gap-2 uppercase tracking-widest font-medium">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Thời gian thực: {new Date().toLocaleDateString('vi-VN')}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden lg:flex flex-col items-end mr-2">
              <span className="text-[10px] text-slate-500 font-bold uppercase">Market Status</span>
              <span className="text-xs text-white font-medium">Open / Active</span>
            </div>
            <button className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all active:scale-95">
              <RefreshCw size={18} />
            </button>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600 border-2 border-white/20 shadow-lg shadow-indigo-500/20"></div>
          </div>
        </header>

        {/* Message Container */}
        <div className="flex-1 backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-8 flex flex-col overflow-hidden relative">
          <div className="flex-1 space-y-6 overflow-y-auto pr-4 custom-scrollbar">
            <AnimatePresence mode="popLayout">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} items-start gap-4`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center shrink-0 shadow-lg shadow-sky-500/20">
                      <span className="text-[10px] font-bold text-white uppercase">AI</span>
                    </div>
                  )}
                  <div 
                    className={`
                      max-w-[85%] p-5 rounded-2xl text-sm leading-relaxed overflow-hidden
                      ${msg.role === 'user' 
                        ? 'bg-sky-600/20 border border-sky-500/30 rounded-tr-none text-slate-200' 
                        : 'bg-white/5 border border-white/10 rounded-tl-none text-slate-300 shadow-xl'
                      }
                    `}
                  >
                    <div className="prose prose-invert prose-sm max-w-none prose-p:leading-relaxed prose-pre:bg-slate-900/50 prose-pre:border prose-pre:border-white/10 prose-table:border prose-table:border-white/10 prose-th:bg-white/5 prose-th:p-2 prose-td:p-2 prose-td:border prose-td:border-white/5">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                    </div>
                    {msg.calcData && renderChart(msg.calcData)}
                    <span className="text-[10px] mt-2 block opacity-30">
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {isLoading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start gap-4">
                <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center">
                  <span className="text-[10px] font-bold text-white">AI</span>
                </div>
                <div className="bg-white/5 border border-white/10 px-5 py-4 rounded-2xl rounded-tl-none flex items-center gap-1.5">
                  <div className="w-1 h-1 bg-sky-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="w-1 h-1 bg-sky-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-1 h-1 bg-sky-400 rounded-full animate-bounce"></div>
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="mt-6 relative isolate">
            <div className="absolute inset-x-0 -top-12 h-12 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none"></div>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Hỏi em về thuế, đầu tư hoặc tính toán lãi suất..."
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-5 px-6 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/50 placeholder-slate-500 text-white transition-all backdrop-blur-xl shadow-2xl shadow-black/50"
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading}
              className={`
                absolute right-3 top-1/2 -translate-y-1/2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg active:scale-95
                ${!input.trim() || isLoading 
                  ? 'bg-white/5 text-slate-600' 
                  : 'bg-sky-500 hover:bg-sky-400 text-white shadow-sky-500/30'
                }
              `}
            >
              Gửi tin
            </button>
          </div>
        </div>

        {/* Footer actions */}
        <div className="hidden md:flex justify-center gap-4">
          {[
            { label: "Phân tích mã cổ phiếu", color: "sky" },
            { label: "Kế hoạch Thuế", color: "indigo" },
            { label: "Tính toán Khoản vay", color: "rose" },
            { label: "Tài chính BĐS", color: "emerald" }
          ].map((action) => (
            <button 
              key={action.label}
              onClick={() => handleSend(action.label)}
              className={`px-5 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-xs font-bold text-slate-300 hover:text-white hover:bg-white/10 hover:border-${action.color}-500/50 transition-all shadow-xl active:scale-95`}
            >
              {action.label}
            </button>
          ))}
        </div>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
}
