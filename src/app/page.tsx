"use client";

import { useState, useEffect, useRef } from "react";
import { Home, MessageSquare, Settings, LogOut, Clock, Image as ImageIcon, ChevronDown, Send, ChevronLeft } from "lucide-react";

const STORAGE_KEY = "equipe_nk_user";
const CARGOS = ["pescador", "ligador", "manda-chuva"];

function normalizeRole(role: string) {
  return role === "Admin" ? "manda-chuva" : role;
}

function loadSession(): any {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.id ? parsed : null;
  } catch {
    return null;
  }
}

function saveSession(session: any) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(session)); } catch {}
}

function clearSession() {
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
}

function getNowTime() {
  return new Date().toTimeString().slice(0, 5);
}

function formatDate(value: string) {
  if (!value) return "";
  const parts = value.split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentRole, setCurrentRole] = useState("manda-chuva");
  const [needsInstall, setNeedsInstall] = useState(false);
  const [showLoginAnyway, setShowLoginAnyway] = useState(false);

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
  const [generatedCode, setGeneratedCode] = useState<{ name: string; code: string } | null>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [plate, setPlate] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [specification, setSpecification] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");

  const kicked = useRef(false);

  // =========================================================================
  // INÍCIO: recupera a sessão (aparelho ou cookie) e detecta iPhone sem app instalado
  // =========================================================================
  useEffect(() => {
    const standalone =
      (navigator as any).standalone === true ||
      window.matchMedia("(display-mode: standalone)").matches;
    const ua = navigator.userAgent;
    const isIOS =
      /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    setNeedsInstall(isIOS && !standalone);

    const local = loadSession();
    if (local) {
      setUser(local);
      setCurrentRole(local.role ?? "manda-chuva");
      setIsLoggedIn(true);
      setBooting(false);
    }

    (async () => {
      try {
        const res = await fetch("/api/me", {
          headers: local?.token ? { Authorization: `Bearer ${local.token}` } : {},
        });
        if (res.ok) {
          const me = await res.json();
          const session = { id: me.id, name: me.name, role: normalizeRole(me.role) };
          saveSession(session);
          setUser(session);
          if (!local || local.role !== session.role) setCurrentRole(session.role);
          setIsLoggedIn(true);
        } else if (res.status === 401) {
          clearSession();
          setUser(null);
          setIsLoggedIn(false);
        }
      } catch {
        // sem internet: mantém o que já estava salvo
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  // =========================================================================
  // LOGIN E LOGOUT
  // =========================================================================
  const handleLogout = () => {
    clearSession();
    setIsLoggedIn(false);
    setUser(null);
    setCode("");
    setCurrentRole("manda-chuva");
    setActiveTab("dashboard");
  };

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const legacyToken = loadSession()?.token;
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
        ...(legacyToken ? { Authorization: `Bearer ${legacyToken}` } : {}),
      },
    });
    if (res.status === 401 && !kicked.current) {
      kicked.current = true;
      handleLogout();
      alert("Sua sessão terminou ou o seu acesso foi cancelado.");
    }
    return res;
  };

  const fetchSafe = async (url: string) => {
    try {
      const res = await authFetch(url);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await response.json();

      if (!response.ok) {
        alert(data.error || "Código inválido!");
        return;
      }

      const session = { id: data.id, name: data.name, role: normalizeRole(data.role) };
      saveSession(session);
      kicked.current = false;

      setUser(session);
      setCurrentRole(session.role);
      setIsLoggedIn(true);

      try { navigator.storage?.persist?.(); } catch {}
    } catch (err) {
      alert("Erro ao conectar com o servidor.");
    }
  };

  const handleLogoutClick = async () => {
    if (!confirm("Ao sair, você vai precisar de um novo código do administrador para entrar de novo. Sair mesmo?")) return;
    kicked.current = true;
    try { await authFetch("/api/logout", { method: "POST" }); } catch {}
    handleLogout();
  };

  // Confere a sessão a cada 30s (pega suspensão e mudança de cargo)
  useEffect(() => {
    if (!isLoggedIn) return;
    const check = async () => {
      try {
        const res = await authFetch("/api/me");
        if (!res.ok) return;
        const me = await res.json();
        const role = normalizeRole(me.role);
        const saved = loadSession();
        if (saved && saved.role !== role) {
          const updated = { ...saved, role };
          saveSession(updated);
          setUser(updated);
          setCurrentRole(role);
        }
      } catch {}
    };
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, [isLoggedIn]);

  // Preenche o horário com a hora atual ao abrir a tela de registro
  useEffect(() => {
    if (activeTab === "job") setTime((prev) => prev || getNowTime());
  }, [activeTab]);

  // Registros (atualiza a cada 10s para aparecerem os comentários novos)
  useEffect(() => {
    if (!isLoggedIn || activeTab !== "job") return;
    if (currentRole !== "ligador" && currentRole !== "manda-chuva") return;
    const load = () => fetchSafe("/api/records").then((data) => setRecords(data));
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, [activeTab, currentRole, isLoggedIn]);

  // Chat (polling a cada 3s) e lista de membros
  useEffect(() => {
    if (!isLoggedIn) return;

    if (activeTab === "chat") {
      fetchSafe("/api/messages").then((data) => setMessages(data));
      const interval = setInterval(() => {
        fetchSafe("/api/messages").then((data) => setMessages(data));
      }, 3000);
      return () => clearInterval(interval);
    }

    if (activeTab === "admin" && currentRole === "manda-chuva") {
      fetchSafe("/api/admin/members").then((data) => setMembers(data));
    }
  }, [activeTab, currentRole, isLoggedIn]);

  // =========================================================================
  // AÇÕES DO SISTEMA
  // =========================================================================
  const handleSaveRecord = async () => {
    if (!plate || !location || !date || !time || !specification.trim()) {
      alert("Preencha todos os campos!");
      return;
    }
    try {
      const res = await authFetch("/api/records", {
        method: "POST",
        body: JSON.stringify({
          plate,
          location,
          date,
          time,
          specification: specification.trim(),
          photoUrl: photo,
        }),
      });
      if (!res.ok) { const err = await res.json().catch(() => ({})); alert(err.error || "Erro."); return; }
      alert("Registro enviado!");
      setPlate(""); setLocation(""); setDate(""); setTime(""); setSpecification(""); setPhoto(null);
      setActiveTab("dashboard");
    } catch (err) { alert("Erro."); }
  };

  const startEditComment = (r: any) => {
    setEditingCommentId(r.id);
    setCommentDraft(r.adminComment || "");
  };

  const cancelEditComment = () => {
    setEditingCommentId(null);
    setCommentDraft("");
  };

  const saveComment = async (id: string, text: string) => {
    try {
      const res = await authFetch(`/api/records/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ comment: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { alert(data.error || "Erro ao salvar comentário."); return; }
      setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, ...data } : r)));
      cancelEditComment();
    } catch {
      alert("Erro ao conectar com o servidor.");
    }
  };

  const handleSendMessage = async () => {
    if (!chatMessage.trim()) return;
    try {
      const res = await authFetch("/api/messages", {
        method: "POST",
        body: JSON.stringify({ content: chatMessage }),
      });
      if (res.ok) {
        const newMsg = await res.json();
        setMessages((prev) => [...prev, newMsg]);
        setChatMessage("");
      }
    } catch (err) { console.error(err); }
  };

  const handleCreateMember = async () => {
    if (!newMemberName) { alert("Nome é obrigatório"); return; }
    try {
      const res = await authFetch("/api/admin/members", {
        method: "POST",
        body: JSON.stringify({ name: newMemberName, cargo: newMemberCargo }),
      });
      if (res.ok) {
        const newMember = await res.json();
        setMembers((prev) => [...prev, newMember]);
        setInviteLink(`nk.app/convite/${newMember.accessCode.code}`);
        setNewMemberName("");
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Erro ao criar membro.");
      }
    } catch (err) { alert("Erro ao criar membro."); }
  };

  // ---- Gerenciar membros ----
  const refreshMembers = async () => {
    const data = await fetchSafe("/api/admin/members");
    setMembers(data);
  };

  const memberAction = async (id: string, body: object) => {
    try {
      const res = await authFetch(`/api/admin/members/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { alert(data.error || "Erro."); return null; }
      await refreshMembers();
      return data;
    } catch {
      alert("Erro ao conectar com o servidor.");
      return null;
    }
  };

  const handleSuspend = (m: any) => {
    if (confirm(`Suspender ${m.name}? Ele perde o acesso na hora.`)) memberAction(m.id, { action: "suspend" });
  };

  const handleReactivate = (m: any) => memberAction(m.id, { action: "reactivate" });

  const handleSetCargo = (m: any, cargo: string) => memberAction(m.id, { action: "setCargo", cargo });

  const handleNewCode = async (m: any) => {
    if (!confirm(`Gerar um novo código para ${m.name}? O código antigo deixa de funcionar.`)) return;
    const data = await memberAction(m.id, { action: "newCode" });
    if (data?.code) setGeneratedCode({ name: m.name, code: data.code });
  };

  const handleDeleteMember = async (m: any) => {
    if (!confirm(`EXCLUIR ${m.name}? Isso apaga também as mensagens e os registros dele. Não dá para desfazer.`)) return;
    try {
      const res = await authFetch(`/api/admin/members/${m.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { alert(data.error || "Erro ao excluir."); return; }
      await refreshMembers();
    } catch {
      alert("Erro ao conectar com o servidor.");
    }
  };

  const getCurrentDate = () => {
    const days = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
    const months = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    const now = new Date();
    return `${days[now.getDay()]}, ${now.getDate()} de ${months[now.getMonth()]}`;
  };

  // =========================================================================
  // RENDERIZAÇÃO
  // =========================================================================
  if (booting) {
    return <div className="h-dvh bg-black" />;
  }

  if (!isLoggedIn) {
    const blockForm = needsInstall && !showLoginAnyway;
    return (
      <div className="min-h-dvh bg-black flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#0d0d0f] border border-gray-800 rounded-xl p-8 shadow-2xl animate-fade-in">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-serif text-white font-bold tracking-tighter">EQUIPE <span className="text-red-600">NK.</span></h1>
            <p className="text-gray-500 tracking-widest text-xs mt-2 uppercase">Acesso Restrito</p>
          </div>

          {blockForm ? (
            <div className="space-y-4">
              <div className="bg-[#c5a059]/10 border border-[#c5a059]/40 rounded-xl p-4 text-sm text-gray-200 space-y-2">
                <p className="font-bold text-[#c5a059]">Antes de entrar</p>
                <p>Seu código só funciona <strong>uma vez</strong>. Instale o app primeiro:</p>
                <ol className="list-decimal list-inside space-y-1 text-gray-300">
                  <li>Toque em <strong>Compartilhar</strong> (quadrado com seta para cima).</li>
                  <li>Role a lista e toque em <strong>Adicionar à Tela de Início</strong>.</li>
                  <li>Deixe <strong>Abrir como App</strong> ligado e toque em <strong>Adicionar</strong>.</li>
                  <li>Abra o app pela tela de início e digite o código lá.</li>
                </ol>
              </div>
              <button onClick={() => setShowLoginAnyway(true)} className="w-full text-xs text-gray-500 hover:text-gray-300 underline">
                Continuar sem instalar
              </button>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-gray-400 text-sm mb-2">Código de Acesso</label>
                <input type="text" value={code} onChange={(e) => setCode(e.target.value)} className="w-full bg-black border border-gray-700 rounded-lg p-3 text-white outline-none focus:border-red-600 transition-colors" placeholder="Insira seu código" />
              </div>
              <button className="w-full bg-red-700 hover:bg-red-600 text-white font-bold py-3 rounded-lg transition-all transform hover:scale-105 active:scale-95">ENTRAR</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const roleNames: Record<string, string> = { "manda-chuva": "Manda-Chuva", ligador: "Ligador", pescador: "Pescador" };

  return (
    <div className="h-dvh bg-black flex justify-center text-white font-sans overflow-hidden">
      <div className="w-full max-w-md bg-[#050505] h-dvh flex flex-col relative border-x border-[#222]">

        <header
          className="flex justify-between items-center px-6 pb-2 relative z-20"
          style={{ paddingTop: "calc(env(safe-area-inset-top) + 1.5rem)" }}
        >
          <h1 className="text-xl font-extrabold tracking-tighter">EQUIPE <span className="text-red-600">NK.</span></h1>

          {currentRole === "manda-chuva" && (
            <div className="relative">
              <button
                onClick={() => setShowRoleMenu(!showRoleMenu)}
                className="flex items-center gap-1 bg-[#121214] border border-[#333] rounded-full px-3 py-1.5 text-xs font-semibold text-[#c5a059] hover:border-red-600 cursor-pointer"
              >
                {roleNames[currentRole]} <ChevronDown size={14} />
              </button>
              {showRoleMenu && (
                <div className="absolute right-0 top-full mt-2 bg-[#1a1a1a] border border-[#333] rounded-xl p-1 w-32 z-50 shadow-xl animate-fade-in">
                  {["manda-chuva", "ligador", "pescador"].map((r) => (
                    <div key={r} onClick={() => { setCurrentRole(r); setShowRoleMenu(false); }} className="px-3 py-2 text-sm rounded-lg hover:bg-red-700 hover:text-white cursor-pointer transition-colors capitalize">{roleNames[r]}</div>
                  ))}
                </div>
              )}
            </div>
          )}
        </header>

        <main
          className="flex-1 overflow-y-auto px-6 pt-4 relative"
          style={{ paddingBottom: "calc(6rem + env(safe-area-inset-bottom))" }}
        >
          <div key={activeTab} className="animate-fade-in-up">
            {activeTab === "dashboard" && (
              <div className="space-y-6">
                <div className="bg-gradient-to-br from-red-900/20 to-transparent border border-red-900/30 rounded-2xl p-6 relative overflow-hidden">
                  <span className="absolute -right-4 -bottom-6 text-8xl font-black text-white/5 pointer-events-none select-none tracking-tighter">NK</span>
                  <h1 className="text-2xl font-extrabold mb-1">Olá, {user?.name?.split(" ")[0] || "Membro"}.</h1>
                  <p className="text-[#c5a059] text-sm font-medium mb-4">{roleNames[currentRole]}</p>
                  <div className="inline-flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-full text-xs text-gray-400">
                    <Clock size={14} /> {getCurrentDate()}
                  </div>
                </div>

                <h3 className="text-base font-bold flex items-center gap-2"><Settings size={18} className="text-gray-500" /> Status do Trabalho</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5"><div className="text-3xl font-extrabold mb-1">{records.length}</div><div className="text-xs text-gray-500 font-medium">Total de Registros</div></div>
                  <div className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5"><div className="text-3xl font-extrabold mb-1 text-green-500">{records.filter((r) => r.status === "Aprovado").length}</div><div className="text-xs text-gray-500 font-medium">Aprovados</div></div>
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

                {currentRole === "pescador" && (
                  <div className="space-y-4">
                    <h2 className="text-2xl font-extrabold mb-1">Novo Registro</h2>
                    <label className="border-2 border-dashed border-[#333] rounded-2xl p-8 flex flex-col items-center justify-center text-gray-500 cursor-pointer hover:border-[#c5a059] transition-colors mb-4 relative overflow-hidden">
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) { const reader = new FileReader(); reader.onloadend = () => setPhoto(reader.result as string); reader.readAsDataURL(file); } }} />
                      {photo ? <img src={photo} alt="Placa" className="w-full h-32 object-cover rounded-xl" /> : <><ImageIcon size={32} className="mb-2" /><span className="font-semibold text-sm">Anexar Foto</span></>}
                    </label>
                    <div><label className="block text-sm font-semibold text-gray-400 mb-1">Placa</label><input type="text" value={plate} onChange={(e) => setPlate(e.target.value)} className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                    <div><label className="block text-sm font-semibold text-gray-400 mb-1">Local</label><input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><label className="block text-sm font-semibold text-gray-400 mb-1">Data</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                      <div><label className="block text-sm font-semibold text-gray-400 mb-1">Horário</label><input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-400 mb-1">Especificação</label>
                      <textarea value={specification} onChange={(e) => setSpecification(e.target.value)} rows={3} maxLength={300} placeholder="Ex: entrando na rua, parado na sinaleira..." className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600 resize-none" />
                    </div>
                    <button onClick={handleSaveRecord} className="w-full bg-red-700 text-white font-bold py-4 rounded-xl mt-4 hover:bg-red-600 transition-all transform hover:scale-105 active:scale-95">Enviar</button>
                  </div>
                )}

                {(currentRole === "ligador" || currentRole === "manda-chuva") && (
                  <div className="space-y-4">
                    <h2 className="text-2xl font-extrabold mb-1">Registros</h2>
                    {records.length === 0 && <p className="text-gray-500 text-center">Nenhum registro.</p>}
                    {records.map((r) => (
                      <div key={r.id} className="bg-[#0d0d0f] border border-[#222] rounded-2xl p-5 mb-4 animate-fade-in">
                        <div className="flex justify-between text-xs text-gray-500 mb-2 border-b border-[#222] pb-2">
                          <span>Autor: {r.author.name}</span>
                          <span>{formatDateTime(r.createdAt)}</span>
                        </div>
                        {r.photoUrl ? <img src={r.photoUrl} alt="Placa" className="h-32 w-full object-cover rounded-lg mb-4" /> : <div className="h-32 bg-[#111] border border-[#333] rounded-lg flex items-center justify-center text-gray-600 text-xs mb-4">[Sem Foto]</div>}
                        <p className="text-sm text-gray-300 mb-1"><strong className="text-[#c5a059]">Placa:</strong> {r.plate}</p>
                        <p className="text-sm text-gray-300 mb-1"><strong className="text-[#c5a059]">Local:</strong> {r.location}</p>
                        <p className="text-sm text-gray-300 mb-1"><strong className="text-[#c5a059]">Data e hora:</strong> {formatDate(r.date)}{r.time ? ` às ${r.time}` : ""}</p>
                        {r.specification && (
                          <p className="text-sm text-gray-300 mb-1"><strong className="text-[#c5a059]">Especificação:</strong> {r.specification}</p>
                        )}

                        {r.adminComment && editingCommentId !== r.id && (
                          <div className="mt-3 bg-[#c5a059]/10 border border-[#c5a059]/40 rounded-xl p-3">
                            <p className="text-[10px] font-bold text-[#c5a059] mb-1">📌 AVISO DA ADMINISTRAÇÃO</p>
                            <p className="text-sm text-gray-200 whitespace-pre-wrap">{r.adminComment}</p>
                            {r.adminCommentBy && (
                              <p className="text-[10px] text-gray-500 mt-2">
                                {r.adminCommentBy}{r.adminCommentAt ? ` · ${formatDateTime(r.adminCommentAt)}` : ""}
                              </p>
                            )}
                          </div>
                        )}

                        {currentRole === "manda-chuva" && (
                          editingCommentId === r.id ? (
                            <div className="mt-3 space-y-2">
                              <textarea
                                value={commentDraft}
                                onChange={(e) => setCommentDraft(e.target.value)}
                                rows={3}
                                maxLength={500}
                                placeholder="Escreva o aviso para este registro..."
                                className="w-full bg-[#121214] border border-[#333] rounded-xl p-3 text-sm text-white outline-none focus:border-red-600 resize-none"
                              />
                              <div className="flex gap-2">
                                <button onClick={() => saveComment(r.id, commentDraft)} className="bg-red-700 hover:bg-red-600 text-white text-xs font-bold px-4 py-2 rounded-lg">Salvar</button>
                                {r.adminComment && (
                                  <button onClick={() => saveComment(r.id, "")} className="bg-red-900/20 border border-red-900/50 text-red-500 text-xs px-4 py-2 rounded-lg">Remover</button>
                                )}
                                <button onClick={cancelEditComment} className="bg-[#121214] border border-[#333] text-gray-400 text-xs px-4 py-2 rounded-lg">Cancelar</button>
                              </div>
                            </div>
                          ) : (
                            <button onClick={() => startEditComment(r)} className="mt-3 text-xs text-[#c5a059] hover:text-white">
                              {r.adminComment ? "Editar comentário" : "+ Comentar"}
                            </button>
                          )
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "chat" && (
              <div className="flex flex-col h-[70dvh]">
                <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                  <div className="text-center text-xs text-gray-600 mb-4">ÚLTIMAS 24 HORAS</div>
                  {messages.map((msg, i) => (
                    <div key={i} className={`flex flex-col max-w-[85%] ${msg.author.id === user?.id ? "ml-auto items-end" : "mr-auto items-start"}`}>
                      <span className="text-xs text-gray-500 mb-1">{msg.author.name}</span>
                      <div className={`p-3 rounded-2xl text-sm ${msg.author.id === user?.id ? "bg-red-700 text-white rounded-tr-none" : "bg-[#1e1e20] text-gray-200 rounded-tl-none"}`}>{msg.content}</div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 bg-[#050505] pt-4 border-t border-[#222]">
                  <input type="text" value={chatMessage} onChange={(e) => setChatMessage(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleSendMessage()} placeholder="Escreva..." className="flex-1 bg-[#121214] border border-[#333] rounded-full p-4 text-white outline-none focus:border-red-600" />
                  <button onClick={handleSendMessage} className="w-14 h-14 bg-red-600 rounded-full flex items-center justify-center hover:bg-red-500 transition-all transform hover:scale-110 active:scale-90"><Send size={20} /></button>
                </div>
              </div>
            )}

            {activeTab === "admin" && currentRole === "manda-chuva" && (
              <div>
                <h2 className="text-2xl font-extrabold mb-6">Administração</h2>
                <div className="flex gap-2 overflow-x-auto pb-4 mb-4">
                  {["membros", "convidar"].map((tab) => (
                    <button key={tab} onClick={() => setActiveAdminTab(tab)} className={`px-4 py-2 rounded-full text-sm whitespace-nowrap transition-colors ${activeAdminTab === tab ? "bg-red-700 text-white font-semibold" : "bg-[#121214] border border-[#333] text-gray-400"}`}>{tab === "membros" ? "Membros" : "Convidar"}</button>
                  ))}
                </div>

                {activeAdminTab === "membros" && (
                  <div className="space-y-4 animate-fade-in">
                    {generatedCode && (
                      <div className="p-4 bg-[#0d0d0f] border border-green-900/50 rounded-xl">
                        <p className="text-xs text-green-500 mb-2">Novo código de {generatedCode.name}. Vale uma vez só:</p>
                        <div className="flex items-center justify-between bg-black p-3 rounded-lg border border-[#333]">
                          <span className="text-sm text-gray-300 font-mono">{generatedCode.code}</span>
                          <div className="flex gap-3">
                            <button onClick={() => { navigator.clipboard.writeText(generatedCode.code); alert("Copiado!"); }} className="text-xs text-red-500 hover:text-red-400">Copiar</button>
                            <button onClick={() => setGeneratedCode(null)} className="text-xs text-gray-500 hover:text-gray-300">Fechar</button>
                          </div>
                        </div>
                      </div>
                    )}

                    {members.map((m) => {
                      const isSelf = m.id === user?.id;
                      const suspended = m.status === "SUSPENDED";
                      const cargoValue = normalizeRole(m.cargo);
                      return (
                        <div key={m.id} className={`bg-[#0d0d0f] border border-[#222] p-4 rounded-xl space-y-3 ${suspended ? "opacity-60" : ""}`}>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-[#1a1a1a] rounded-full flex items-center justify-center font-bold text-[#c5a059] shrink-0">{m.name[0]}</div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-sm font-bold text-white truncate">{m.name}{isSelf && " (você)"}</h4>
                              <p className="text-xs text-gray-500">{cargoValue}</p>
                            </div>
                            {suspended && <span className="text-[10px] font-bold text-red-500 border border-red-900/50 bg-red-900/20 rounded-full px-2 py-1">SUSPENSO</span>}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <select
                              value={cargoValue}
                              disabled={isSelf}
                              onChange={(e) => handleSetCargo(m, e.target.value)}
                              className="bg-[#121214] border border-[#333] rounded-lg px-2 py-1.5 text-xs text-white outline-none disabled:opacity-40"
                            >
                              {!CARGOS.includes(cargoValue) && <option value={cargoValue}>{cargoValue}</option>}
                              {CARGOS.map((c) => <option key={c} value={c}>{roleNames[c]}</option>)}
                            </select>

                            <button onClick={() => handleNewCode(m)} className="bg-[#121214] border border-[#333] rounded-lg px-3 py-1.5 text-xs text-gray-300 hover:border-[#c5a059]">Novo código</button>

                            {!isSelf && (suspended ? (
                              <button onClick={() => handleReactivate(m)} className="bg-green-900/20 border border-green-900/50 rounded-lg px-3 py-1.5 text-xs text-green-500 hover:bg-green-800/30">Reativar</button>
                            ) : (
                              <button onClick={() => handleSuspend(m)} className="bg-yellow-900/20 border border-yellow-900/50 rounded-lg px-3 py-1.5 text-xs text-yellow-500 hover:bg-yellow-800/30">Suspender</button>
                            ))}

                            {!isSelf && (
                              <button onClick={() => handleDeleteMember(m)} className="bg-red-900/20 border border-red-900/50 rounded-lg px-3 py-1.5 text-xs text-red-500 hover:bg-red-800/30">Excluir</button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeAdminTab === "convidar" && (
                  <div className="space-y-4 animate-fade-in">
                    <div><label className="block text-sm font-semibold text-gray-400 mb-2">Nome do Membro</label><input type="text" value={newMemberName} onChange={(e) => setNewMemberName(e.target.value)} placeholder="Ex: Pedro Santos" className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600" /></div>
                    <div><label className="block text-sm font-semibold text-gray-400 mb-2">Cargo</label><select value={newMemberCargo} onChange={(e) => setNewMemberCargo(e.target.value)} className="w-full bg-[#121214] border border-[#333] rounded-xl p-4 text-white outline-none focus:border-red-600"><option value="pescador">Pescador</option><option value="ligador">Ligador</option><option value="manda-chuva">Manda-Chuva</option></select></div>
                    <button onClick={handleCreateMember} className="w-full bg-red-700 text-white font-bold py-4 rounded-xl mt-2 hover:bg-red-600 transition-all transform hover:scale-105 active:scale-95">Gerar Código de Convite</button>

                    {inviteLink && (
                      <div className="mt-6 p-4 bg-[#0d0d0f] border border-green-900/50 rounded-xl animate-fade-in">
                        <p className="text-xs text-green-500 mb-2">Código gerado! Vale uma vez só. Envie para o membro:</p>
                        <div className="flex items-center justify-between bg-black p-3 rounded-lg border border-[#333]">
                          <span className="text-sm text-gray-300 font-mono">{inviteLink.split("/").pop()}</span>
                          <button onClick={() => { navigator.clipboard.writeText(inviteLink.split("/").pop() || ""); alert("Copiado!"); }} className="text-xs text-red-500 hover:text-red-400">Copiar</button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        <nav
          className="absolute bottom-0 w-full bg-[#0a0a0a] border-t border-[#222] flex justify-around items-start z-50"
          style={{ height: "calc(4rem + env(safe-area-inset-bottom))", paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <button onClick={() => setActiveTab("dashboard")} className={`flex flex-col items-center justify-center w-1/4 h-16 gap-1 transition-colors ${activeTab === "dashboard" || activeTab === "job" ? "text-red-500" : "text-gray-500"}`}><Home size={22} /><span className="text-[10px] font-bold">Início</span></button>
          <button onClick={() => setActiveTab("chat")} className={`flex flex-col items-center justify-center w-1/4 h-16 gap-1 transition-colors ${activeTab === "chat" ? "text-red-500" : "text-gray-500"}`}><MessageSquare size={22} /><span className="text-[10px] font-bold">Chat</span></button>
          {currentRole === "manda-chuva" && (
            <button onClick={() => setActiveTab("admin")} className={`flex flex-col items-center justify-center w-1/4 h-16 gap-1 transition-colors ${activeTab === "admin" ? "text-red-500" : "text-gray-500"}`}><Settings size={22} /><span className="text-[10px] font-bold">Admin</span></button>
          )}
          <button onClick={handleLogoutClick} className="flex flex-col items-center justify-center w-1/4 h-16 gap-1 text-gray-500 hover:text-white transition-colors"><LogOut size={22} /><span className="text-[10px] font-bold">Sair</span></button>
        </nav>
      </div>
    </div>
  );
}