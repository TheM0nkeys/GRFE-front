import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiError } from '../../models/api-error';
import { AuthService } from '../../service/auth.service';

@Component({
  selector: 'app-minha-conta',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './minha-conta.component.html',
  styleUrl: './minha-conta.component.scss'
})
export class MinhaContaComponent {
  senhaAtual = '';
  novaSenha = '';
  confirmarSenha = '';
  erro = '';
  mensagem = '';
  salvando = false;

  constructor(private readonly authService: AuthService) {}

  alterarSenha(): void {
    this.erro = '';
    this.mensagem = '';

    if (this.novaSenha !== this.confirmarSenha) {
      this.erro = 'A confirmação da nova senha não corresponde.';
      return;
    }

    if (!this.senhaAtual || this.novaSenha.length < 12 || this.novaSenha.length > 72) {
      this.erro = 'Informe a senha atual e uma nova senha entre 12 e 72 caracteres.';
      return;
    }

    if (this.novaSenha.toLocaleLowerCase() === this.authService.obterLogin()?.toLocaleLowerCase()) {
      this.erro = 'A senha não pode ser igual ao login.';
      return;
    }

    this.salvando = true;
    this.authService.alterarMinhaSenha({
      senhaAtual: this.senhaAtual,
      novaSenha: this.novaSenha
    }).subscribe({
      next: () => {
        this.senhaAtual = '';
        this.novaSenha = '';
        this.confirmarSenha = '';
        this.mensagem = 'Senha alterada com sucesso.';
        this.salvando = false;
      },
      error: (error: HttpErrorResponse) => {
        const apiError = error.error as Partial<ApiError> | null;
        this.erro = apiError?.mensagem ?? error.message;
        this.salvando = false;
      }
    });
  }
}
