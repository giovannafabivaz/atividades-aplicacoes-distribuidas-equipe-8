// Rota inicial de cada perfil. Centraliza o destino usado por login, layouts e telas de bloqueio.
export type PerfilUsuario = 'CIDADAO' | 'GESTOR' | 'ADMINISTRADOR';

export function rotaInicialPorPerfil(usuario: any): string {
  if (!usuario) return '/login';
  const perfil = usuario.tipo_perfil || usuario.perfil;
  if (perfil === 'ADMINISTRADOR') return '/admin';
  if (perfil === 'GESTOR') return '/gestor';
  return '/';
}
