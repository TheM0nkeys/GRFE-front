import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { ApiError } from '../../models/api-error';
import { CriarUsuarioRequest, PerfilUsuario, UsuarioAdmin } from '../../models/usuario-admin';
import { Funcionario } from '../../models/funcionario';
import { AuthService } from '../../service/auth.service';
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
  readonly ehAdmin: boolean;
  erro = '';
  mensagem = '';
  novoUsuario: Omit<CriarUsuarioRequest, 'funcionarioId'> & { funcionarioId: number | null } =
    this.usuarioVazio();
  readonly perfis: { valor: PerfilUsuario; rotulo: string }[] = [
    { valor: 'USUARIO', rotulo: 'Usuário' },
    { valor: 'ADMIN', rotulo: 'Administrador' }
  ];

  constructor(
    private readonly usuarioService: UsuarioService,
    private readonly funcionarioService: FuncionarioService,
    authService: AuthService
  ) {
    this.ehAdmin = authService.ehAdmin();
  }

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
    if (!this.ehAdmin) {
      this.erro = 'Somente administradores podem criar usuários.';
      return;
    }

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

  excluir(usuario: UsuarioAdmin): void {
    if (!this.ehAdmin) {
      this.erro = 'Somente administradores podem excluir usuários.';
      return;
    }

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

  especialidadesFuncionario(usuario: UsuarioAdmin): string {
    const funcionario = this.funcionarios.find((item) => item.id === usuario.funcionarioId);
    return funcionario?.especialidades.length
      ? funcionario.especialidades.join(', ')
      : 'Nenhuma especialidade informada';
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
