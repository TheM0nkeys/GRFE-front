import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { ApiError } from '../../models/api-error';
import { CriarUsuarioRequest, PerfilUsuario, UsuarioAdmin } from '../../models/usuario-admin';
import { Funcionario } from '../../models/funcionario';
import { FuncionarioService } from '../../service/funcionario.service';
import { UsuarioService } from '../../service/usuario.service';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './usuarios.component.html',
  styleUrl: './usuarios.component.scss'
})
export class UsuariosComponent implements OnInit {
  usuarios: UsuarioAdmin[] = [];
  funcionarios: Funcionario[] = [];
  carregando = false;
  salvando = false;
  erro = '';
  mensagem = '';
  senhaEmEdicaoId: number | null = null;
  novaSenha = '';
  novoUsuario: Omit<CriarUsuarioRequest, 'funcionarioId'> & { funcionarioId: number | null } =
    this.usuarioVazio();
  readonly perfis: { valor: PerfilUsuario; rotulo: string }[] = [
    { valor: 'USUARIO', rotulo: 'Usuário' },
    { valor: 'ADMIN', rotulo: 'Administrador' }
  ];

  constructor(
    private readonly usuarioService: UsuarioService,
    private readonly funcionarioService: FuncionarioService
  ) {}

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.carregando = true;
    this.erro = '';
    forkJoin({
      usuarios: this.usuarioService.listar(),
      funcionarios: this.funcionarioService.listar()
    }).subscribe({
      next: ({ usuarios, funcionarios }) => {
        this.usuarios = usuarios;
        this.funcionarios = funcionarios;
        this.carregando = false;
      },
      error: (error: HttpErrorResponse) => this.mostrarErro(error)
    });
  }

  criar(): void {
    this.erro = '';
    this.mensagem = '';
    const login = this.novoUsuario.login.trim();
    if (!/^[A-Za-z0-9._-]{3,50}$/.test(login)) {
      this.erro = 'O login deve ter de 3 a 50 caracteres: letras, números, ponto, hífen ou sublinhado.';
      return;
    }
    if (this.novoUsuario.senha.length < 12 || this.novoUsuario.senha.length > 72) {
      this.erro = 'A senha deve ter entre 12 e 72 caracteres.';
      return;
    }
    if (this.novoUsuario.senha.toLocaleLowerCase() === login.toLocaleLowerCase()) {
      this.erro = 'A senha não pode ser igual ao login.';
      return;
    }
    if (this.novoUsuario.funcionarioId === null) {
      this.erro = 'Selecione o funcionário vinculado à conta.';
      return;
    }

    this.salvando = true;
    const dados: CriarUsuarioRequest = {
      ...this.novoUsuario,
      login,
      funcionarioId: this.novoUsuario.funcionarioId
    };
    this.usuarioService.criar(dados).subscribe({
      next: () => {
        this.novoUsuario = this.usuarioVazio();
        this.mensagem = 'Usuário criado com sucesso.';
        this.salvando = false;
        this.carregar();
      },
      error: (error: HttpErrorResponse) => {
        this.salvando = false;
        this.mostrarErro(error);
      }
    });
  }

  iniciarRedefinicaoSenha(id: number): void {
    this.senhaEmEdicaoId = id;
    this.novaSenha = '';
    this.erro = '';
    this.mensagem = '';
  }

  redefinirSenha(id: number): void {
    this.erro = '';
    this.mensagem = '';
    if (this.novaSenha.length < 12 || this.novaSenha.length > 72) {
      this.erro = 'A senha deve ter entre 12 e 72 caracteres.';
      return;
    }
    this.usuarioService.redefinirSenha(id, { novaSenha: this.novaSenha }).subscribe({
      next: () => {
        this.senhaEmEdicaoId = null;
        this.novaSenha = '';
        this.mensagem = 'Senha redefinida com sucesso.';
      },
      error: (error: HttpErrorResponse) => this.mostrarErro(error)
    });
  }

  excluir(usuario: UsuarioAdmin): void {
    if (!window.confirm(`Deseja excluir o usuário "${usuario.login}"?`)) {
      return;
    }

    this.erro = '';
    this.mensagem = '';
    this.usuarioService.excluir(usuario.id).subscribe({
      next: () => {
        this.mensagem = 'Usuário excluído com sucesso.';
        this.carregar();
      },
      error: (error: HttpErrorResponse) => this.mostrarErro(error)
    });
  }

  nomeFuncionario(usuario: UsuarioAdmin): string {
    return usuario.funcionarioNome
      ?? this.funcionarios.find((funcionario) => funcionario.id === usuario.funcionarioId)?.nome
      ?? `Funcionário #${usuario.funcionarioId}`;
  }

  private usuarioVazio(): Omit<CriarUsuarioRequest, 'funcionarioId'> & { funcionarioId: number | null } {
    return { login: '', senha: '', role: 'USUARIO', funcionarioId: null };
  }

  private mostrarErro(error: HttpErrorResponse): void {
    const apiError = error.error as Partial<ApiError> | null;
    this.erro = apiError?.mensagem ?? error.message;
    this.carregando = false;
  }
}
