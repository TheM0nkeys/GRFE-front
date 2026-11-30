export type PerfilUsuario = 'ADMIN' | 'USUARIO';

export interface UsuarioAdmin {
  id: number;
  login: string;
  role: PerfilUsuario;
  funcionarioId: number;
  funcionarioNome?: string;
}

export interface CriarUsuarioRequest {
  login: string;
  senha: string;
  role: PerfilUsuario;
  funcionarioId: number;
}

export interface RedefinirSenhaUsuarioRequest {
  novaSenha: string;
}
