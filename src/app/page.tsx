"use client";

import { useState, useEffect } from "react";
import { Home, MessageSquare, Settings, LogOut, Clock, Image as ImageIcon, ChevronDown, Send, ChevronLeft } from "lucide-react";

export default function App() {
  // =========================================================================
  // LEITURA DO LOCALSTORAGE NA INICIALIZAÇÃO (EVITA O "FLASH" DA TELA DE LOGIN)
  // =========================================================================
  const [user, setUser] = useState<any>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem("equipe_nk_user");
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { return null; }
      }
    }
    return null;
  });

  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    if (typeof window !== 'undefined') {
      return !!localStorage.getItem("equipe_nk_user");
    }
    return false;
  });

  const [currentRole, setCurrentRole] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem("equipe_nk_user");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          return parsed.role === 'Admin' ? 'manda-chuva' : parsed.role;
        } catch (e) { return "manda-chuva"; }
      }
    }
    return "manda-chuva";
  });

  // =========================================================================
  // OUTROS ESTADOS
  // =========================================================================
  const [code, setCode] = useState("");
  const [activeTab, setActiveTab] = useState("dashboard");
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [activeAdminTab, setActiveAdminTab] = useState("membros");
  const [messages, setMessages] = useState<any[]>([]);
  const [chatMessage, setChatMessage] = useState("");
  const [members, setMembers] = useState<any[]>([]);
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberCargo, setNewMemberCargo] = useState("pescador");
  const [inviteLink, setInviteLink] = useState("");
  const [records, setRecords] = useState<any[]>([]);
  const [plate, setPlate] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);

  const fetchSafe = async (url: string) => {
    try {
      const res = await fetch(url);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  };

  // Busca de dados (chat com polling a cada 3s)
  useEffect(() => {
    if (!isLoggedIn) return;

    if (activeTab === "job" && (currentRole === "ligador" || currentRole === "manda-chuva")) {
      fetchSafe('/api/records').then(data => setRecords(data));
    }
    
    if (activeTab === "chat") {
      fetchSafe('/api/messages').then(data => setMessages(data));
      const interval = setInterval(() => {
        fetchSafe('/api/messages').then(data => setMessages(data));
      }, 3000);
      return () => clearInterval(interval);
    }

    if (activeTab === "admin" && currentRole === "manda-chuva") {
      fetchSafe('/api/admin/members').then(data => setMembers(data));
    }
  }, [activeTab, currentRole, isLoggedIn]);

  // =========================================================================
  // LOGIN E LOGOUT
  // =========================================================================
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code }),
      });
      const data = await response.json();
      
      if (!response.ok) { 
        alert(data.error || "Código inválido!"); 
        return; 
      }

      const userToSave = { ...data, role: data.role === 'Admin' ? 'manda-chuva' : data.role };
      localStorage.setItem("equipe_nk_user", JSON.stringify(userToSave));

      setUser(userToSave);
      setCurrentRole(userToSave.role); 
      setIsLoggedIn(true);
    } catch (err) { 
      alert("Erro ao conectar com o servidor."); 
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("equipe_nk_user");
    setIsLoggedIn(false);
    setUser(null);
    setCode("");
    setCurrentRole("manda-chuva");
  };

  // =========================================================================
  // AÇÕES DO SISTEMA
  // =========================================================================
  const handleSaveRecord = async () => {
    if (!plate || !location || !date) { alert("Preencha todos os campos!"); return; }
    try {
      const res = await fetch('/api/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plate, location, date, authorId: user.id, photoUrl: photo }),
      });
      if (!res.ok) { const err = await res.json(); alert(err.error || "Erro."); return; }
      alert("Registro enviado!");
      setPlate(""); setLocation(""); setDate(""); setPhoto(null);
      setActiveTab("dashboard");
    } catch (err) { alert("Erro."); }
  };

  const handleSendMessage = async () => {
    if (!chatMessage.trim()) return;
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: chatMessage, authorId: user.id }),
      });
      if (res.ok) {
        const newMsg = await res.json();
        setMessages(prev => [...prev, newMsg]);
        setChatMessage("");
      }
    } catch (err) { console.error(err); }
  };

  const handleCreateMember = async () => {
    if (!newMemberName) { alert("Nome é obrigatório"); return; }
    try {
      const res = await fetch('/api/admin/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newMemberName, cargo: newMemberCargo }),
      });
      if (res.ok) {
        const newMember = await res.json();
        setMembers(prev => [...prev, newMember]);
        setInviteLink(`nk.app/convite/${newMember.accessCode.code}`);
        setNewMemberName("");
      }
    } catch (err) { alert("Erro ao criar membro."); }
  };

  const getCurrentDate = () => {
    const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    const now = new Date();
    return `${days[now.getDay()]}, ${now.getDate()} de ${months[now.getMonth()]}`;
  };

  // =========================================================================
  // RENDERIZAÇÃO
  // =========================================================================
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#0d0d0f] border border-gray-800 rounded-xl p-8 shadow-2xl animate-fade-in">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-serif text-white font-bold tracking-tighter">EQUIPE <span className="text-red-600">NK.</span></h1>
            <p className="text-gray-500 tracking-widest text-xs mt-2 uppercase">Acesso Restrito</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-gray-400 text-sm mb-2">Código de Acesso</label>
              <input type="text" value={code} onChange={(e) => setCode(e.target.value)} className="w-full bg-black border border-gray-700 rounded-lg p-3 text-white outline-none focus:border-red-600 transition-colors" placeholder="Insira seu código" />
            </div>
            <button className="w-full bg-red-700 hover:bg-red-600 text-white font-bold py-3 rounded-lg transition-all transform hover:scale-105 active:scale-95">ENTRAR</button>
          </form>
        </div>
      </div>
    );
  }

  const roleNames: Record<string, string> = { 'manda-chuva': 'Manda-Chuva', 'ligador': 'Ligador', 'pescador': 'Pescador' };

  return (
    <div className="min-h-screen bg-black flex justify-center text-white font-sans overflow-hidden">
      <div className="w-full max-w-md bg-[#050505] min-h-screen flex flex-col relative border-x border-[#222]">
        
        <header className="flex justify-between items-center p-6 pb-2 relative z-20">
          <h1 className="text-xl font-extrabold tracking-tighter">EQUIPE <span className="text-red-600">NK.</span></h1>
          
          {currentRole === 'manda-chuva' && (
            <div className="relative">
              <button 
                onClick={() => setShowRoleMenu(!showRoleMenu)} 
                className="flex items-center gap-1 bg-[#121214] border border-[#333] rounded-full px-3 py-1.5 text-xs font-semibold text-[#c5a059] hover:border-red-600 cursor-pointer"
              >
                {roleNames[currentRole]} <ChevronDown size={14} />
              </button>
              {showRoleMenu && (
                <div className="absolute right-0 top-full mt-2 bg-[#1a1a1a] border border-[#333] rounded-xl p-1 w-32 z-50 shadow-xl animate-fade-in">
                  {['manda-chuva', 'ligador', 'pescador'].map((r) => (
                    <div key={r} onClick={() => { setCurrentRole(r); setShowRoleMenu(false); }} className="px-3 py-2 text-sm rounded-lg hover:bg-red-700 hover:text-white cursor-pointer transition-colors capitalize">{roleNames[r]}</div>
                  ))}
                </div>
              )}
            </div>
          )}
        </header>

        <main className="flex-1 overflow-y-auto p-6 pb-24 relative">
          <div key={activeTab} className="animate-fade-in-up">
            {activeTab === "dashboard" && (
              <div className="space-y-6">
                <div className="bg-gradient-to-br from-red-900/20 to-transparent border border-red-900/30 rounded-2xl p-6 relative overflow-hidden">
                  <span className="absolute -right-4 -bottom-6 text-8xl font-black text-white/5 pointer-events-none select-none tracking-tighter">NK</span>
                  <h1 className="text-2xl font-extrabold mb-1">Olá, {user?.name?.split(' ')[0] || 'Membro'}.</h1>
                  <p className="text-[#c5a059] text-sm font-medium mb-4">{roleNames[currentRole]}</p>
                  <div className="inline-flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-full text-xs text-gray-400">
                    <Clock size={14} /> {getCurrentDate()}
                  </div>
                </div>

                <h3 className="text-base font-bold flex items-center gap-2"><Settings size={18} className="text-gray-500"/> Status do Trabalho</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5"><div className="text-3xl font-extrabold mb-1">{records.length}</div><div className="text-xs text-gray-500 font-medium">Total de Registros</div></div>
                  <div className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5"><div className="text-3xl font-extrabold mb-1 text-green-500">{records.filter(r => r.status === 'Aprovado').length}</div><div className="text-xs text-gray-500 font-medium">Aprovados</div></div>
                </div>

                <div onClick={() => setActiveTab("job")} className="bg-[#0d0d0f] border border-[#333] rounded-2xl p-5 flex items-center gap-4 cursor-pointer hover:border-red-600 transition-all transform hover:scale-105 active:scale-95 group">
                  <div className="text-4xl">🚗</div>
                  <div><h2 className="text-lg font-extrabold">Acidente</h2><p className="text-xs text-gray-500 mb-2">Registro de ocorrências.</p><span className="bg-red-900/20 text-red-500 border border-red-900/50 px-3 py-1 rounded-full text-xs font-semibold group-hover:bg-red-700 group-hover:text-white transition-colors">Acessar</span></div>
                </div>
              </div>
            )}

            {activeTab === "job" && (
              <div className="space-y-4">
                <button onClick={() => setActiveTab("dashboard")} className="flex items-center gap-1 text-red-500 text-sm font-semibold mb-6"><ChevronLeft size={20} /> Voltar</button>
                
                {currentRole === 'pescador' && (
                  <div className="space-y-4">
                    <h2 className="text-2xl font-extrabold mb-1">Novo Registro</h2>
                    <label className="border-2 border-dashed border-[#333] rounded-2xl p-8 flex flex-col items-center justify-center text-gray-500 cursor-pointer hover:border-[#c5a059] transition-colors mb-4 relative overflow-hidden">
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => setPhoto(reader.result as string); reader.readAsDataURL(file); } }} />
                      {photo ? <img src={photo} alt="Placa" className="w-full h-32 object-cover rounded-xl" /> : <><ImageIcon size={32} className="mb-2" /><span className="font-semibold text-sm">Anexar Foto</span></>}
                    </label>
                    <div><label className="block text-sm font-semibold text-gray-400 mb-1">Placa</label><input type="text" value={plate} onChange={(e) => setPlate(e.target.value)} className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                    <div><label className="block text-sm font-semibold text-gray-400 mb-1">Local</label><input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                    <div><label className="block text-sm font-semibold text-gray-400 mb-1">Data</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                    <button onClick={handleSaveRecord} className="w-full bg-red-700 text-white font-bold py-4 rounded-xl mt-4 hover:bg-red-600 transition-all transform hover:scale-105 active:scale-95">Enviar</button>
                  </div>
                )}

                {(currentRole === 'ligador' || currentRole === 'manda-chuva') && (
                  <div className="space-y-4">
                    <h2 className="text-2xl font-extrabold mb-1">Registros</h2>
                    {records.length === 0 && <p className="text-gray-500 text-center">Nenhum registro.</p>}
                    {records.map((r) => (
                      <div key={r.id} className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5 mb-4 animate-fade-in">
                        <div className="flex justify-between text-xs text-gray-500 mb-2 border-b border-[#222] pb-2"><span>Autor: {r.author.name}</span><span>{new Date(r.createdAt).toLocaleDateString()}</span></div>
                        {r.photoUrl ? <img src={r.photoUrl} alt="Placa" className="h-32 w-full object-cover rounded-lg mb-4" /> : <div className="h-32 bg-[#111] border border-[#333] rounded-lg flex items-center justify-center text-gray-600 text-xs mb-4">[Sem Foto]</div>}
                        <p className="text-sm text-gray-300 mb-1"><strong className="text-[#c5a059]">Placa:</strong> {r.plate}</p>
                        <p className="text-sm text-gray-300 mb-1"><strong className="text-[#c5a059]">Local:</strong> {r.location}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "chat" && (
              <div className="flex flex-col h-[70vh]">
                <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                  <div className="text-center text-xs text-gray-600 mb-4">ÚLTIMAS 24 HORAS</div>
                  {messages.map((msg, i) => (
                    <div key={i} className={`flex flex-col max-w-[85%] ${msg.author.id === user.id ? 'ml-auto items-end' : 'mr-auto items-start'}`}>
                      <span className="text-xs text-gray-500 mb-1">{msg.author.name}</span>
                      <div className={`p-3 rounded-2xl text-sm ${msg.author.id === user.id ? 'bg-red-700 text-white rounded-tr-none' : 'bg-[#1e1e20] text-gray-200 rounded-tl-none'}`}>{msg.content}</div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 bg-[#050505] pt-4 border-t border-[#222]">
                  <input type="text" value={chatMessage} onChange={(e) => setChatMessage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} placeholder="Escreva..." className="flex-1 bg-[#121214] border border-[#333] rounded-full p-4 text-white outline-none focus:border-red-600" />
                  <button onClick={handleSendMessage} className="w-14 h-14 bg-red-600 rounded-full flex items-center justify-center hover:bg-red-500 transition-all transform hover:scale-110 active:scale-90"><Send size={20} /></button>
                </div>
              </div>
            )}

            {activeTab === "admin" && currentRole === "manda-chuva" && (
              <div>
                <h2 className="text-2xl font-extrabold mb-6">Administração</h2>
                <div className="flex gap-2 overflow-x-auto pb-4 mb-4">
                  {['membros', 'convidar'].map(tab => (
                    <button key={tab} onClick={() => setActiveAdminTab(tab)} className={`px-4 py-2 rounded-full text-sm whitespace-nowrap transition-colors ${activeAdminTab === tab ? 'bg-red-700 text-white font-semibold' : 'bg-[#121214] border border-[#333] text-gray-400'}`}>{tab === 'membros' ? 'Membros' : 'Convidar'}</button>
                  ))}
                </div>

                {activeAdminTab === 'membros' && (
                  <div className="space-y-4 animate-fade-in">
                    {members.map((m) => (
                      <div key={m.id} className="flex items-center justify-between bg-[#0d0d0f] border border-[#222] p-4 rounded-xl">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-[#1a1a1a] rounded-full flex items-center justify-center font-bold text-[#c5a059]">{m.name[0]}</div>
                          <div><h4 className="text-sm font-bold text-white">{m.name}</h4><p className="text-xs text-gray-500">{m.cargo}</p></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeAdminTab === 'convidar' && (
                  <div className="space-y-4 animate-fade-in">
                    <div><label className="block text-sm font-semibold text-gray-400 mb-2">Nome do Membro</label><input type="text" value={newMemberName} onChange={(e) => setNewMemberName(e.target.value)} placeholder="Ex: Pedro Santos" className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                    <div><label className="block text-sm font-semibold text-gray-400 mb-2">Cargo</label><select value={newMemberCargo} onChange={(e) => setNewMemberCargo(e.target.value)} className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600"><option value="pescador">Pescador</option><option value="ligador">Ligador</option><option value="manda-chuva">Manda-Chuva</option></select></div>
                    <button onClick={handleCreateMember} className="w-full bg-red-700 text-white font-bold py-4 rounded-xl mt-2 hover:bg-red-600 transition-all transform hover:scale-105 active:scale-95">Gerar Código de Convite</button>
                    
                    {inviteLink && (
                      <div className="mt-6 p-4 bg-[#0d0d0f] border border-green-900/50 rounded-xl animate-fade-in">
                        <p className="text-xs text-green-500 mb-2">Código gerado com sucesso! Envie para o membro:</p>
                        <div className="flex items-center justify-between bg-black p-3 rounded-lg border border-[#333]">
                          <span className="text-sm text-gray-300 font-mono">{inviteLink.split('/').pop()}</span>
                          <button onClick={() => { navigator.clipboard.writeText(inviteLink.split('/').pop() || ""); alert("Copiado!"); }} className="text-xs text-red-500 hover:text-red-400">Copiar</button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        <nav className="absolute bottom-0 w-full bg-[#0a0a0a] border-t border-[#222] flex justify-around items-center h-16 z-50 pb-safe">
          <button onClick={() => setActiveTab("dashboard")} className={`flex flex-col items-center justify-center w-1/4 h-full gap-1 transition-colors ${activeTab === 'dashboard' || activeTab === 'job' ? 'text-red-500' : 'text-gray-500'}`}><Home size={22} /><span className="text-[10px] font-bold">Início</span></button>
          <button onClick={() => setActiveTab("chat")} className={`flex flex-col items-center justify-center w-1/4 h-full gap-1 transition-colors ${activeTab === 'chat' ? 'text-red-500' : 'text-gray-500'}`}><MessageSquare size={22} /><span className="text-[10px] font-bold">Chat</span></button>
          {currentRole === 'manda-chuva' && (
            <button onClick={() => setActiveTab("admin")} className={`flex flex-col items-center justify-center w-1/4 h-full gap-1 transition-colors ${activeTab === 'admin' ? 'text-red-500' : 'text-gray-500'}`}><Settings size={22} /><span className="text-[10px] font-bold">Admin</span></button>
          )}
          <button onClick={handleLogout} className="flex flex-col items-center justify-center w-1/4 h-full gap-1 text-gray-500 hover:text-white transition-colors"><LogOut size={22} /><span className="text-[10px] font-bold">Sair</span></button>
        </nav>
      </div>
    </div>
  );
}