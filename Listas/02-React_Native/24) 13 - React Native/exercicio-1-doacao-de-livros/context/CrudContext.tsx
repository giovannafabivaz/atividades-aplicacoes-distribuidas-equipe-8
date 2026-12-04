import React, { createContext, useContext, useRef, useState } from 'react';
import { config, Item } from '../data/config';

type Dados = Record<string, string>;

type CrudContextType = {
  itens: Item[];
  editando: Item | null;
  aviso: string;
  adicionar: (dados: Dados) => void; // CREATE
  atualizar: (id: string, dados: Dados) => void; // UPDATE
  excluir: (id: string) => void; // DELETE
  iniciarEdicao: (id: string) => void;
  cancelarEdicao: () => void;
  restaurarExemplos: () => void;
  limparTudo: () => void;
};

const CrudContext = createContext<CrudContextType | null>(null);

const novoId = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const sufixo = config.feminino ? 'a' : 'o';
const nomeItem = config.itemSingular.charAt(0).toUpperCase() + config.itemSingular.slice(1);

export function CrudProvider({ children }: { children: React.ReactNode }) {
  const [itens, setItens] = useState<Item[]>(config.inicial);
  const [editando, setEditando] = useState<Item | null>(null);
  const [aviso, setAviso] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function mostrarAviso(texto: string) {
    setAviso(texto);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAviso(''), 3000);
  }

  function adicionar(dados: Dados) {
    setItens((atual) => [{ id: novoId(), ...dados }, ...atual]);
    mostrarAviso(`${nomeItem} cadastrad${sufixo} com sucesso!`);
  }

  function atualizar(id: string, dados: Dados) {
    setItens((atual) => atual.map((i) => (i.id === id ? { id, ...dados } : i)));
    setEditando(null);
    mostrarAviso(`${nomeItem} atualizad${sufixo} com sucesso!`);
  }

  function excluir(id: string) {
    setItens((atual) => atual.filter((i) => i.id !== id));
    if (editando?.id === id) setEditando(null);
    mostrarAviso(`${nomeItem} excluíd${sufixo} com sucesso!`);
  }

  function iniciarEdicao(id: string) {
    const item = itens.find((i) => i.id === id);
    if (item) setEditando(item);
  }

  function cancelarEdicao() {
    setEditando(null);
  }

  function restaurarExemplos() {
    setItens(config.inicial);
    setEditando(null);
    mostrarAviso('Dados de exemplo restaurados.');
  }

  function limparTudo() {
    setItens([]);
    setEditando(null);
    mostrarAviso('Todos os registros foram apagados.');
  }

  return (
    <CrudContext.Provider
      value={{
        itens, editando, aviso, adicionar, atualizar, excluir,
        iniciarEdicao, cancelarEdicao, restaurarExemplos, limparTudo,
      }}
    >
      {children}
    </CrudContext.Provider>
  );
}

export function useCrud() {
  const ctx = useContext(CrudContext);
  if (!ctx) throw new Error('useCrud deve ser usado dentro de <CrudProvider>');
  return ctx;
}
