
import React, { useState, useRef, useEffect } from 'react';
import { Message, BotStatus, Product } from './types';
import { Icons } from './constants';
import { sendMessage, initChat } from './services/gemini';
import ProductCard from './components/ProductCard';
import InstructionGuide from './components/InstructionGuide';

const PRODUCTS: Product[] = [
  {
    name: "فك باند فورت (Spoofer)",
    price: "49.99 ريال",
    features: ["يفك باند البطولات", "نسبة نجاح 100%", "يدعم جميع اللوحات بلا استثناء", "فك نهائي (PERM)"],
    support: "ويندوز 10/11 - جميع المذربوردات",
    delivery: "فوري (كود) إيميل/SMS",
    image: "https://cdn-icons-png.flaticon.com/512/9440/9440333.png",
    link: "https://salla.sa/t3nn/BpwOKQa"
  },
  {
    name: "T3N PERM SPOOFER",
    price: "30 ريال",
    features: ["إصلاح سيريالات نهائي", "يدعم FiveM, Valorant, Rust", "متوافق حتى إصدار 25H2", "استعمال مرة واحدة فقط"],
    support: "ويندوز 10/11 - فك نهائي",
    delivery: "فوري (كود) إيميل/SMS",
    image: "https://cdn-icons-png.flaticon.com/512/903/903417.png",
    link: "https://salla.sa/t3nn/EXGRXdv"
  }
];

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'يا هلا ومرحبا بك في متجر T3N! أبشر بسعدك، معك المساعد الذكي وجاهز لأي استفسار بخصوص السبوفر وفك الباند. وش ودك تسأل عنه؟ إذا عندك خطأ صور الشاشة (Win+Shift+S) وألصقها هنا مباشرة (Ctrl+V). إذا تبي تشوف شرح التشغيل بالصور اضغط على زر "دليل التشغيل" تحت.',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [status, setStatus] = useState<BotStatus>(BotStatus.IDLE);
  const [showGuide, setShowGuide] = useState(false);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    initChat();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          processFile(blob);
        }
      }
    }
  };

  const formatMessage = (content: string) => {
    const urlRegex = /(https?:\/\/[^\s<>()[\]{}|\\^`"']+)/g;
    const parts = content.split(urlRegex);
    
    return parts.map((part, index) => {
      if (part.startsWith('http://') || part.startsWith('https://')) {
        let cleanUrl = part;
        const trailingPuncMatch = part.match(/[.,!?;:]+$/);
        const trailingPunc = trailingPuncMatch ? trailingPuncMatch[0] : '';
        if (trailingPunc) {
          cleanUrl = part.slice(0, -trailingPunc.length);
        }

        return (
          <React.Fragment key={index}>
            <a 
              href={cleanUrl} 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-blue-400 underline hover:text-blue-300 transition-colors break-all font-bold"
            >
              {cleanUrl}
            </a>
            {trailingPunc}
          </React.Fragment>
        );
      }
      return part;
    });
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!input.trim() && !selectedImage) || status === BotStatus.THINKING) return;

    const currentImage = selectedImage;
    const currentInput = input;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: currentInput || (currentImage ? "(أرسل صورة)" : ""),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setSelectedImage(null);
    setStatus(BotStatus.THINKING);

    const assistantMsgId = (Date.now() + 1).toString();
    const assistantMessage: Message = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, assistantMessage]);

    try {
      const base64Data = currentImage ? currentImage.split(',')[1] : undefined;
      const stream = await sendMessage(currentInput, base64Data);
      let fullText = '';
      
      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          fullText += text;
          setMessages(prev => 
            prev.map(m => m.id === assistantMsgId ? { ...m, content: fullText } : m)
          );
        }
      }
      setStatus(BotStatus.IDLE);
    } catch (error) {
      console.error(error);
      setStatus(BotStatus.ERROR);
      setMessages(prev => 
        prev.map(m => m.id === assistantMsgId ? { ...m, content: 'عذراً يا غالي، صار عندي خلل بسيط. جرب مرة ثانية أو تواصل معنا عبر الديسكورد.' } : m)
      );
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#020408] relative overflow-hidden text-white selection:bg-[#1e3a5f]/30">
      {showGuide && <InstructionGuide onClose={() => setShowGuide(false)} />}
      
      {/* Sidebar - Pure Black for High Contrast */}
      <aside className="w-full md:w-80 lg:w-88 bg-black border-l border-white/5 p-6 flex flex-col gap-6 overflow-y-auto custom-scrollbar relative z-10">
        <div className="flex items-center gap-4 mb-2">
          <Icons.Robot />
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">مساعد T3N</h1>
            <p className="text-[#1e3a5f] text-[10px] font-bold uppercase tracking-wider">متجر الحلول النهائية</p>
          </div>
        </div>

        <button 
          onClick={() => setShowGuide(true)}
          className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-amber-500/10 to-amber-600/10 hover:from-amber-500/20 hover:to-amber-600/20 border border-amber-500/20 text-amber-400 py-4 rounded-2xl font-bold transition-all group"
        >
          <Icons.Book /> 
          <span>دليل التشغيل (بالصور)</span>
          <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse group-hover:scale-125 transition-transform"></div>
        </button>

        <div className="space-y-4">
          <h2 className="text-xs font-bold text-zinc-600 uppercase tracking-widest px-1">المنتجات المميزة</h2>
          {PRODUCTS.map((p, i) => (
            <ProductCard key={i} product={p} />
          ))}
        </div>

        <div className="mt-auto space-y-3 pt-6 border-t border-white/5">
          <a href="https://discord.gg/T3N" target="_blank" className="flex items-center justify-center gap-2 w-full bg-[#5865F2] hover:bg-[#4752C4] text-white py-3 rounded-xl font-bold transition-all shadow-lg">
            <Icons.Discord /> ديسكورد المتجر
          </a>
          <a href="https://salla.sa/t3nn" target="_blank" className="flex items-center justify-center gap-2 w-full bg-zinc-900 hover:bg-zinc-800 text-white py-3 rounded-xl font-bold transition-all">
            <Icons.Store /> رابط المتجر
          </a>
        </div>
      </aside>

      {/* Main Content Area - Deep Dark Navy Background with subtle texture feel */}
      <main className="flex-1 flex flex-col relative h-[calc(100vh-100px)] md:h-screen z-10 bg-[#05070a] shadow-[inset_0_0_100px_rgba(0,0,0,0.8)]">
        <header className="md:hidden flex items-center justify-between p-4 bg-black border-b border-white/5">
           <div className="flex items-center gap-3">
             <div dir="ltr" className="w-8 h-8 rounded-lg flex items-center justify-center border border-[#1e3a5f]/30 bg-[#05070a]">
                <span className="text-[#1e3a5f] font-black text-[10px] tracking-tighter">T</span>
                <span className="text-white font-black text-[10px] tracking-tighter">3N</span>
             </div>
             <span className="font-bold text-white">مساعد متجر T3N</span>
           </div>
           <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.4)]"></div>
        </header>

        {/* Chat Area Container */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-10 space-y-8 custom-scrollbar">
          <div className="max-w-5xl mx-auto space-y-8">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'} animate-fade-in`}>
                <div className={`max-w-[92%] md:max-w-[85%] flex gap-4 ${msg.role === 'user' ? 'flex-row' : 'flex-row-reverse'}`}>
                  <div className={`mt-1 shrink-0`}>
                    {msg.role === 'assistant' ? (
                      <div dir="ltr" className="w-10 h-10 rounded-xl flex items-center justify-center shadow-[0_0_15px_rgba(30,58,95,0.3)] border border-[#1e3a5f]/30 bg-[#05070a]">
                         <span className="text-[#1e3a5f] font-black text-[10px] tracking-tighter">T</span>
                         <span className="text-white font-black text-[10px] tracking-tighter">3N</span>
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-[#0f172a] border border-white/10 flex items-center justify-center text-zinc-500 shadow-xl">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>
                      </div>
                    )}
                  </div>
                  <div className={`p-5 rounded-2xl text-sm md:text-[15px] leading-relaxed shadow-2xl transition-all duration-300 ${msg.role === 'user' ? 'bg-[#0f172a] border border-white/5 text-zinc-200 rounded-tr-none' : 'bg-[#1e3a5f]/10 border border-[#1e3a5f]/20 text-zinc-100 rounded-tl-none hover:bg-[#1e3a5f]/15'}`}>
                    <div className="whitespace-pre-wrap">{formatMessage(msg.content)}</div>
                    {msg.role === 'assistant' && msg.content === '' && (
                      <div className="flex gap-1.5 py-1"><div className="w-2 h-2 bg-[#1e3a5f] rounded-full animate-bounce"></div><div className="w-2 h-2 bg-[#1e3a5f] rounded-full animate-bounce [animation-delay:-0.15s]"></div><div className="w-2 h-2 bg-[#1e3a5f] rounded-full animate-bounce [animation-delay:-0.3s]"></div></div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div ref={chatEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 md:p-8 lg:px-12 bg-gradient-to-t from-[#020408] via-[#020408] to-transparent">
          <form onSubmit={handleSendMessage} className="max-w-5xl mx-auto relative group">
            {selectedImage && (
              <div className="absolute bottom-full left-0 mb-4 animate-fade-in">
                <div className="relative inline-block">
                  <img src={selectedImage} alt="Preview" className="w-24 h-24 object-cover rounded-xl border-2 border-[#1e3a5f] shadow-2xl" />
                  <button onClick={() => setSelectedImage(null)} type="button" className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-[10px] font-bold transition-transform hover:scale-110 shadow-lg">X</button>
                </div>
              </div>
            )}
            <input 
              type="text" 
              value={input} 
              onChange={(e) => setInput(e.target.value)} 
              onPaste={handlePaste}
              placeholder="اسأل هنا أو ألصق صورة الخطأ (Ctrl+V)..." 
              disabled={status === BotStatus.THINKING}
              className="w-full bg-[#0a0f1a] border border-white/5 text-white pl-32 pr-6 py-6 rounded-2xl focus:outline-none focus:border-[#1e3a5f]/40 focus:ring-2 focus:ring-[#1e3a5f]/5 transition-all placeholder:text-zinc-700 shadow-2xl text-base"
            />
            <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-3">
              <button 
                type="button" onClick={() => fileInputRef.current?.click()}
                className="p-3 bg-zinc-900/30 hover:bg-zinc-800/50 text-zinc-500 hover:text-white rounded-xl transition-all border border-white/5"
                title="إرفاق صورة"
              >
                <Icons.Image />
              </button>
              <button 
                type="submit" disabled={(!input.trim() && !selectedImage) || status === BotStatus.THINKING}
                className="p-3 bg-[#1e3a5f]/80 hover:bg-[#1e3a5f] text-white rounded-xl transition-all disabled:opacity-20 shadow-xl shadow-[#1e3a5f]/10"
              >
                <Icons.Send />
              </button>
            </div>
            <input type="file" ref={fileInputRef} onChange={handleImageSelect} accept="image/*" className="hidden" />
          </form>
          
          <div className="flex justify-center items-center gap-8 mt-6 opacity-10 text-[9px] font-bold tracking-[0.2em] text-zinc-500 uppercase">
             <span>T3N STORE</span> 
             <div className="w-1 h-1 bg-zinc-700 rounded-full"></div>
             <span>ULTIMATE SOLUTIONS</span> 
             <div className="w-1 h-1 bg-zinc-700 rounded-full"></div>
             <span>PREMIUM SUPPORT</span>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
