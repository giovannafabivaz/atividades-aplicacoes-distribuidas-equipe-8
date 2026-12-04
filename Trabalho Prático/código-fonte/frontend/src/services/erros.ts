import axios from 'axios';

/**
 * Extrai a mensagem a exibir para o usuário a partir de um erro de chamada à API.
 * Ordem: campo "erro" da API → campo "mensagem" → texto padrão por status → alternativa.
 * Nunca devolve o texto técnico do Axios ("Request failed with status code ...").
 */
export function mensagemDaApi(erro: unknown, alternativa = 'Não foi possível concluir a operação.'): string {
  if (axios.isAxiosError(erro)) {
    const dados: any = erro.response?.data;
    if (dados && typeof dados === 'object') {
      if (typeof dados.erro === 'string' && dados.erro.trim()) return dados.erro;
      if (typeof dados.mensagem === 'string' && dados.mensagem.trim()) return dados.mensagem;
    }
    const status = erro.response?.status;
    if (!status) return 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';
    if (status === 401) return 'Sua sessão expirou. Entre novamente.';
    if (status === 403) return 'Você não tem permissão para realizar esta ação.';
    if (status === 404) return 'Registro não encontrado.';
    if (status === 409) return 'A operação conflita com dados existentes.';
    if (status >= 500) return 'O servidor encontrou um erro. Tente novamente em instantes.';
    return alternativa;
  }
  // Erros lançados pelo próprio app (validações locais) já têm texto pensado para o usuário.
  if (erro instanceof Error && erro.message && !/status code \d+/i.test(erro.message)) {
    return erro.message;
  }
  return alternativa;
}

/** Status HTTP do erro, quando houver resposta do servidor. */
export function statusDoErro(erro: unknown): number | undefined {
  return axios.isAxiosError(erro) ? erro.response?.status : undefined;
}
