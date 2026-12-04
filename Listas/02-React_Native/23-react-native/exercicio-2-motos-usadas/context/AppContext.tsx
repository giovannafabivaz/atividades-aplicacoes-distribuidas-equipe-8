import React, { createContext, useContext, useState } from 'react';

export type Usuario = { nome: string; email: string; senha: string };

// Usuário de teste, para entrar sem precisar se cadastrar
const usuarioDemo: Usuario = { nome: 'Usuário Demo', email: 'demo@demo.com', senha: '123456' };

export type Mensagem = {
  id: string;
  vendedorId: string;
  motoId: string;
  texto: string;
  hora: string;
};

type AppContextType = {
  usuario: Usuario | null;
  login: (email: string, senha: string) => string | null; // retorna mensagem de erro ou null
  cadastrar: (nome: string, email: string, senha: string) => string | null;
  logout: () => void;
  mensagens: Mensagem[];
  enviarMensagem: (vendedorId: string, motoId: string, texto: string) => void;
};

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [usuarios, setUsuarios] = useState<Usuario[]>([usuarioDemo]);
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);

  function login(email: string, senha: string) {
    if (!email.trim() || !senha) return 'Informe e-mail e senha.';
    const encontrado = usuarios.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.senha === senha
    );
    if (!encontrado) return 'E-mail ou senha inválidos.';
    setUsuario(encontrado);
    return null;
  }

  function cadastrar(nome: string, email: string, senha: string) {
    if (!nome.trim() || !email.trim() || !senha) return 'Preencha todos os campos.';
    if (!email.includes('@')) return 'Informe um e-mail válido.';
    if (senha.length < 6) return 'A senha deve ter pelo menos 6 caracteres.';
    if (usuarios.some((u) => u.email.toLowerCase() === email.trim().toLowerCase()))
      return 'Já existe um usuário com este e-mail.';
    const novo = { nome: nome.trim(), email: email.trim(), senha };
    setUsuarios([...usuarios, novo]);
    setUsuario(novo);
    return null;
  }

  function logout() {
    setUsuario(null);
  }

  function enviarMensagem(vendedorId: string, motoId: string, texto: string) {
    const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    setMensagens((atual) => [...atual, { id: String(Date.now()), vendedorId, motoId, texto, hora }]);
  }

  return (
    <AppContext.Provider value={{ usuario, login, cadastrar, logout, mensagens, enviarMensagem }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser usado dentro de <AppProvider>');
  return ctx;
}
