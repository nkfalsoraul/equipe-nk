"use client";

import { useState, useEffect } from "react";
import { Home, MessageSquare, Settings, LogOut, Clock, Image as ImageIcon, ChevronDown, Send, ChevronLeft } from "lucide-react";

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [code, setCode] = useState("");
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [currentRole, setCurrentRole] = useState("manda-chuva");
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [activeAdminTab, setActiveAdminTab] = useState("membros");
  const [chatMessage, setChatMessage] = useState("");
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  const [plate, setPlate] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === "job" && (currentRole === "ligador" || currentRole === "manda-chuva")) {
      fetch('/api/records').then(res => res.json()).then(data => setRecords(data)).catch(err => console.error(err));
    }
  }, [activeTab, currentRole]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code }),
      });
      const data = await response.json();
      if (!response.ok) { alert(data.error || "Código inválido!"); return; }
      setUser(data);
      setCurrentRole(data.role === 'Admin' ? 'manda-chuva' : 'pescador');
      setIsLoggedIn(true);
    } catch (err) { alert("Erro ao conectar com o servidor."); }
  };

  const handleQuickAccess = () => {
    setUser({ name: "Dev Teste", id: "dev-123" });
    setCurrentRole("manda-chuva");
    setIsLoggedIn(true);
  };

  const handleSaveRecord = async () => {
    if (!plate || !location || !date) { alert("Preencha todos os campos!"); return; }
    try {
      const res = await fetch('/api/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plate, location, date, authorId: user.id, photoUrl: photo }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Erro ao enviar registro.");
        return;
      }
      alert("Registro enviado com sucesso!");
      setPlate(""); setLocation(""); setDate(""); setPhoto(null);
      setActiveTab("dashboard");
    } catch (err) { alert("Erro ao enviar registro."); }
  };

  const sendMessage = () => {
    if (!chatMessage.trim()) return;
    setChatMessages([...chatMessages, { author: user.name, time: "Agora", text: chatMessage, type: "sent" }]);
    setChatMessage("");
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#0d0d0f] border border-gray-800 rounded-xl p-8 shadow-2xl">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-serif text-white font-bold tracking-tighter">EQUIPE <span className="text-red-600">NK.</span></h1>
            <p className="text-gray-500 tracking-widest text-xs mt-2 uppercase">Acesso Restrito</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-gray-400 text-sm mb-2">Código de Acesso</label>
              <input type="text" value={code} onChange={(e) => setCode(e.target.value)} className="w-full bg-black border border-gray-700 rounded-lg p-3 text-white outline-none focus:border-red-600 transition-colors" placeholder="Ex: ADMIN-1234" />
            </div>
            <button className="w-full bg-red-700 hover:bg-red-600 text-white font-bold py-3 rounded-lg transition-colors">ENTRAR</button>
          </form>
          <div className="mt-6 border-t border-gray-800 pt-4 text-center">
            <button onClick={handleQuickAccess} className="text-xs text-gray-500 hover:text-red-500 transition-colors underline decoration-gray-700 underline-offset-4">⚡ Entrar no Modo de Teste (Dev)</button>
          </div>
        </div>
      </div>
    );
  }

  const roleNames: Record<string, string> = { 'manda-chuva': 'Manda-Chuva', 'ligador': 'Ligador', 'pescador': 'Pescador' };
  const roleDisplay = roleNames[currentRole] || currentRole;

  return (
    <div className="min-h-screen bg-black flex justify-center text-white font-sans">
      <div className="w-full max-w-md bg-[#050505] min-h-screen flex flex-col relative border-x border-[#222]">
        <header className="flex justify-between items-center p-6 pb-2 relative z-20">
          <h1 className="text-xl font-extrabold tracking-tighter">EQUIPE <span className="text-red-600">NK.</span></h1>
          <div className="relative">
            <button onClick={() => setShowRoleMenu(!showRoleMenu)} className="flex items-center gap-1 bg-[#121214] border border-[#333] rounded-full px-3 py-1.5 text-xs font-semibold text-[#c5a059] hover:border-red-600 transition-colors">
              {roleDisplay} <ChevronDown size={14} />
            </button>
            {showRoleMenu && (
              <div className="absolute right-0 top-full mt-2 bg-[#1a1a1a] border border-[#333] rounded-xl p-1 w-32 z-50 shadow-xl">
                {['manda-chuva', 'ligador', 'pescador'].map((r) => (
                  <div key={r} onClick={() => { setCurrentRole(r); setShowRoleMenu(false); }} className="px-3 py-2 text-sm rounded-lg hover:bg-red-700 hover:text-white cursor-pointer transition-colors capitalize">{roleNames[r]}</div>
                ))}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 pb-24">
          {activeTab === "dashboard" && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
              <div className="bg-gradient-to-br from-red-900/20 to-transparent border border-red-900/30 rounded-2xl p-6 relative overflow-hidden">
                <span className="absolute -right-4 -bottom-6 text-8xl font-black text-white/5 pointer-events-none select-none tracking-tighter">NK</span>
                <h1 className="text-2xl font-extrabold mb-1">Olá, {user?.name?.split(' ')[0] || 'Membro'}.</h1>
                <p className="text-[#c5a059] text-sm font-medium mb-4">{roleDisplay}</p>
                <div className="inline-flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-full text-xs text-gray-400"><Clock size={14} /> Segunda, 14 de Outubro</div>
              </div>

              <h3 className="text-base font-bold flex items-center gap-2"><Settings size={18} className="text-gray-500"/> Status do Trabalho</h3>
              
              <div className="grid grid-cols-2 gap-4">
                {currentRole === 'manda-chuva' && (
                  <><div className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5"><div className="text-3xl font-extrabold mb-1">{records.length}</div><div className="text-xs text-gray-500 font-medium">Total de Registros</div></div><div className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5"><div className="text-3xl font-extrabold mb-1 text-green-500">{records.filter(r => r.status === 'Aprovado').length}</div><div className="text-xs text-gray-500 font-medium">Aprovados</div></div></>
                )}
                {currentRole === 'ligador' && (
                  <><div className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5"><div className="text-3xl font-extrabold mb-1 text-yellow-500">{records.filter(r => r.status === 'Pendente').length}</div><div className="text-xs text-gray-500 font-medium">Aguardando Contato</div></div><div className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5"><div className="text-3xl font-extrabold mb-1 text-green-500">{records.filter(r => r.status === 'Aprovado').length}</div><div className="text-xs text-gray-500 font-medium">Contatos Feitos</div></div></>
                )}
                {currentRole === 'pescador' && (
                  <><div className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5"><div className="text-3xl font-extrabold mb-1 text-yellow-500">0</div><div className="text-xs text-gray-500 font-medium">Fotos Hoje</div></div><div className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5"><div className="text-3xl font-extrabold mb-1 text-green-500">0</div><div className="text-xs text-gray-500 font-medium">Aprovadas</div></div></>
                )}
              </div>

              <div onClick={() => setActiveTab("job")} className="bg-[#0d0d0f] border border-[#333] rounded-2xl p-5 flex items-center gap-4 cursor-pointer hover:border-red-600 transition-all group">
                <div className="text-4xl">🚗</div>
                <div><h2 className="text-lg font-extrabold">Acidente</h2><p className="text-xs text-gray-500 mb-2">Registro de ocorrências de trânsito.</p><span className="bg-red-900/20 text-red-500 border border-red-900/50 px-3 py-1 rounded-full text-xs font-semibold group-hover:bg-red-700 group-hover:text-white transition-colors">Acessar Trabalho</span></div>
              </div>
            </div>
          )}

          {activeTab === "job" && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
              <button onClick={() => setActiveTab("dashboard")} className="flex items-center gap-1 text-red-500 text-sm font-semibold mb-6"><ChevronLeft size={20} /> Voltar</button>
              
              {currentRole === 'pescador' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-extrabold mb-1">Novo Registro</h2>
                  <p className="text-xs text-gray-500 mb-4">Anexe as fotos da placa e preencha os dados.</p>
                  
                  <label className="border-2 border-dashed border-[#333] rounded-2xl p-8 flex flex-col items-center justify-center text-gray-500 cursor-pointer hover:border-[#c5a059] hover:text-[#c5a059] transition-colors mb-4 relative overflow-hidden">
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => setPhoto(reader.result as string);
                        reader.readAsDataURL(file);
                      }
                    }} />
                    {photo ? (
                      <img src={photo} alt="Placa" className="w-full h-32 object-cover rounded-xl" />
                    ) : (
                      <><ImageIcon size={32} className="mb-2" /><span className="font-semibold text-sm">Anexar Foto da Placa</span></>
                    )}
                  </label>

                  <div><label className="block text-sm font-semibold text-gray-400 mb-1">Placa do Veículo</label><input type="text" value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="Ex: ABC-1234" className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                  <div><label className="block text-sm font-semibold text-gray-400 mb-1">Local da Ocorrência</label><input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Ex: Av. Paulista, 1000" className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                  <div><label className="block text-sm font-semibold text-gray-400 mb-1">Data</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                  <button onClick={handleSaveRecord} className="w-full bg-red-700 text-white font-bold py-4 rounded-xl mt-4 hover:bg-red-600 transition-colors">Enviar para o Ligador</button>
                </div>
              )}

              {currentRole === 'ligador' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-extrabold mb-1">Registros Recebidos</h2>
                  <p className="text-xs text-gray-500 mb-4">Fotos e dados enviados pelos Pescadores.</p>
                  {records.length === 0 && <p className="text-gray-500 text-center">Nenhum registro encontrado.</p>}
                  {records.map((r) => (
                    <div key={r.id} className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5 mb-4">
                      <div className="flex justify-between text-xs text-gray-500 mb-2 border-b border-[#222] pb-2"><span>Autor: {r.author.name}</span><span>{new Date(r.createdAt).toLocaleDateString()}</span></div>
                      {r.photoUrl ? <img src={r.photoUrl} alt="Placa" className="h-32 w-full object-cover rounded-lg mb-4" /> : <div className="h-32 bg-[#111] border border-[#333] rounded-lg flex items-center justify-center text-gray-600 text-xs mb-4">[Sem Foto]</div>}
                      <p className="text-sm text-gray-300 mb-1"><strong className="text-[#c5a059]">Placa:</strong> {r.plate}</p>
                      <p className="text-sm text-gray-300 mb-1"><strong className="text-[#c5a059]">Local:</strong> {r.location}</p>
                    </div>
                  ))}
                </div>
              )}

              {currentRole === 'manda-chuva' && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-extrabold mb-1">Painel do Trabalho</h2>
                  <p className="text-xs text-gray-500 mb-4">Visão geral de todos os registros.</p>
                  <div className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5 flex justify-between items-center mb-4"><div><div className="text-2xl font-extrabold text-red-500">R$ 0,00</div><div className="text-xs text-gray-500 mt-1">Total Pago em Multas</div></div></div>
                  {records.length === 0 && <p className="text-gray-500 text-center">Nenhum registro encontrado.</p>}
                  {records.map((r) => (
                    <div key={r.id} className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5 mb-4">
                      <div className="flex justify-between text-xs text-gray-500 mb-2 border-b border-[#222] pb-2"><span>Autor: {r.author.name}</span><span className="text-green-500">{r.status}</span></div>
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
            <div className="flex flex-col h-[70vh] animate-in fade-in">
              <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                <div className="text-center text-xs text-gray-600 mb-4">HOJE</div>
                {chatMessages.map((msg, i) => (
                  <div key={i} className={`flex flex-col max-w-[85%] ${msg.type === 'sent' ? 'ml-auto items-end' : 'mr-auto items-start'}`}>
                    <span className="text-xs text-gray-500 mb-1">{msg.author} · {msg.time}</span>
                    <div className={`p-3 rounded-2xl text-sm ${msg.type === 'sent' ? 'bg-red-700 text-white rounded-tr-none' : 'bg-[#1e1e20] text-gray-200 rounded-tl-none'}`}>{msg.text}</div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 bg-[#050505] pt-4 border-t border-[#222]">
                <input type="text" value={chatMessage} onChange={(e) => setChatMessage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendMessage()} placeholder="Escreva no chat..." className="flex-1 bg-[#121214] border border-[#333] rounded-full p-4 text-white outline-none focus:border-red-600" />
                <button onClick={sendMessage} className="w-14 h-14 bg-red-600 rounded-full flex items-center justify-center hover:bg-red-500 transition-colors"><Send size={20} /></button>
              </div>
            </div>
          )}

          {activeTab === "admin" && (
            <div className="animate-in fade-in">
              <h2 className="text-2xl font-extrabold mb-6">Administração</h2>
              <div className="flex gap-2 overflow-x-auto pb-4 mb-4">
                {['membros', 'convidar', 'avisos'].map(tab => (
                  <button key={tab} onClick={() => setActiveAdminTab(tab)} className={`px-4 py-2 rounded-full text-sm whitespace-nowrap transition-colors ${activeAdminTab === tab ? 'bg-red-700 text-white font-semibold' : 'bg-[#121214] border border-[#333] text-gray-400'}`}>{tab.charAt(0).toUpperCase() + tab.slice(1)}</button>
                ))}
              </div>
              {activeAdminTab === 'membros' && (
                <div className="space-y-4">
                  {['Nenhum membro cadastrado além de você.'].map((name, i) => (
                    <div key={i} className="flex items-center justify-between bg-[#0d0d0f] border border-[#222] p-4 rounded-xl"><div className="flex items-center gap-3"><div className="w-10 h-10 bg-[#1a1a1a] rounded-full flex items-center justify-center font-bold text-[#c5a059]">D</div><div><h4 className="text-sm font-bold text-white">Dev Teste</h4><p className="text-xs text-gray-500">Manda-Chuva</p></div></div><button className="bg-[#121214] border border-[#333] text-xs px-3 py-2 rounded-lg hover:text-red-500 hover:border-red-500 transition-colors">Gerenciar</button></div>
                  ))}
                </div>
              )}
              {activeAdminTab === 'convidar' && (
                <div className="space-y-4">
                  <div><label className="block text-sm font-semibold text-gray-400 mb-2">Nome do Novo Membro</label><input type="text" placeholder="Ex: Pedro Santos" className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                  <div><label className="block text-sm font-semibold text-gray-400 mb-2">Cargo Inicial</label><select className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600"><option>Pescador</option><option>Ligador</option><option>Manda-Chuva</option></select></div>
                  <button className="w-full bg-red-700 text-white font-bold py-4 rounded-xl mt-2 hover:bg-red-600">Gerar Link Único</button>
                </div>
              )}
              {activeAdminTab === 'avisos' && (
                <div className="space-y-4">
                  <div><label className="block text-sm font-semibold text-gray-400 mb-2">Título do Aviso</label><input type="text" placeholder="Ex: Meta de Registros" className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                  <div><label className="block text-sm font-semibold text-gray-400 mb-2">Mensagem</label><textarea rows={4} placeholder="Escreva a ordem para a equipe..." className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600 resize-none"></textarea></div>
                  <button className="w-full bg-red-700 text-white font-bold py-4 rounded-xl mt-2 hover:bg-red-600">Publicar Aviso</button>
                </div>
              )}
            </div>
          )}
        </main>

        <nav className="absolute bottom-0 w-full bg-[#0a0a0a] border-t border-[#222] flex justify-around items-center h-16 z-50 pb-safe">
          <button onClick={() => setActiveTab("dashboard")} className={`flex flex-col items-center justify-center w-1/4 h-full gap-1 transition-colors ${activeTab === 'dashboard' || activeTab === 'job' ? 'text-red-500' : 'text-gray-500'}`}><Home size={22} /><span className="text-[10px] font-bold">Início</span></button>
          <button onClick={() => setActiveTab("chat")} className={`flex flex-col items-center justify-center w-1/4 h-full gap-1 transition-colors ${activeTab === 'chat' ? 'text-red-500' : 'text-gray-500'}`}><MessageSquare size={22} /><span className="text-[10px] font-bold">Chat</span></button>
          {currentRole === 'manda-chuva' && (
            <button onClick={() => setActiveTab("admin")} className={`flex flex-col items-center justify-center w-1/4 h-full gap-1 transition-colors ${activeTab === 'admin' ? 'text-red-500' : 'text-gray-500'}`}><Settings size={22} /><span className="text-[10px] font-bold">Admin</span></button>
          )}
          <button onClick={() => setIsLoggedIn(false)} className="flex flex-col items-center justify-center w-1/4 h-full gap-1 text-gray-500 hover:text-white transition-colors"><LogOut size={22} /><span className="text-[10px] font-bold">Sair</span></button>
        </nav>
      </div>
    </div>
  );
}