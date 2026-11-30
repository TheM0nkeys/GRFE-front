import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin, switchMap } from 'rxjs';
import { ApiError } from '../../../models/api-error';
import { Chamado, HistoricoAcionamento, StatusChamado } from '../../../models/chamado';
import { AuthService } from '../../../service/auth.service';
import { ChamadoService } from '../../../service/chamado.service';

@Component({
  selector: 'app-chamado-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './chamado-detail.component.html',
  styleUrl: './chamado-detail.component.scss'
})
export class ChamadoDetailComponent implements OnInit {
  chamado: Chamado | null = null;
  historico: HistoricoAcionamento[] = [];
  carregando = false;
  salvando = false;
  erro = '';
  mensagem = '';
  comentario = '';
  readonly ehAdmin: boolean;
  readonly transicoes: Record<Chamado['status'], StatusChamado[]> = {
    ABERTO: ['EM_ANDAMENTO', 'FECHADO'],
    EM_ANDAMENTO: ['FECHADO'],
    FECHADO: []
  };

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly chamadoService: ChamadoService,
    authService: AuthService
  ) {
    this.ehAdmin = authService.ehAdmin();
  }

  ngOnInit(): void {
    this.route.paramMap.pipe(
      switchMap((parametros) => {
        const id = Number(parametros.get('id'));
        this.carregando = true;
        this.erro = '';
        return forkJoin({
          chamado: this.chamadoService.obter(id),
          historico: this.chamadoService.listarHistorico(id)
        });
      })
    ).subscribe({
      next: ({ chamado, historico }) => {
        this.chamado = chamado;
        this.historico = historico;
        this.carregando = false;
      },
      error: (error: HttpErrorResponse) => this.mostrarErro(error)
    });
  }

  get podeEditar(): boolean {
    return this.chamado !== null && this.chamado.status !== 'FECHADO';
  }

  get mensagemExclusao(): string {
    return this.historico.length
      ? 'Chamados com histórico não podem ser excluídos.'
      : 'A exclusão de chamado é permitida apenas para administradores.';
  }

  atualizarStatus(status: StatusChamado): void {
    if (!this.chamado || !this.transicoes[this.chamado.status].includes(status)) {
      return;
    }

    this.executarAcao(this.chamadoService.atualizarStatus(this.chamado.id, status), 'Status atualizado.');
  }

  reabrir(): void {
    if (!this.chamado || !this.ehAdmin || this.chamado.status !== 'FECHADO') {
      return;
    }

    this.executarAcao(this.chamadoService.reabrir(this.chamado.id), 'Chamado reaberto.');
  }

  adicionarComentario(): void {
    if (!this.chamado || this.chamado.status === 'FECHADO' || !this.comentario.trim()) {
      return;
    }

    this.salvando = true;
    this.erro = '';
    this.chamadoService.adicionarHistorico(this.chamado.id, {
      comentario: this.comentario.trim()
    }).subscribe({
      next: () => {
        this.comentario = '';
        this.mensagem = 'Comentário adicionado.';
        const chamadoId = this.chamado?.id;
        if (chamadoId !== undefined) {
          this.carregarDetalhes(chamadoId);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.salvando = false;
        this.mostrarErro(error);
      }
    });
  }

  excluir(): void {
    if (!this.chamado || !this.ehAdmin || this.historico.length) {
      return;
    }

    if (!window.confirm('Deseja excluir este chamado?')) {
      return;
    }

    this.salvando = true;
    this.erro = '';
    this.chamadoService.excluir(this.chamado.id).subscribe({
      next: () => {
        void this.router.navigate(['/navbar/chamados']);
      },
      error: (error: HttpErrorResponse) => {
        this.salvando = false;
        this.mostrarErro(error);
      }
    });
  }

  private executarAcao(requisicao: ReturnType<ChamadoService['reabrir']>, sucesso: string): void {
    this.salvando = true;
    this.erro = '';
    this.mensagem = '';
    requisicao.subscribe({
      next: () => {
        this.mensagem = sucesso;
        const chamadoId = this.chamado?.id;
        if (chamadoId !== undefined) {
          this.carregarDetalhes(chamadoId);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.salvando = false;
        this.mostrarErro(error);
      }
    });
  }

  private carregarDetalhes(id: number): void {
    forkJoin({
      chamado: this.chamadoService.obter(id),
      historico: this.chamadoService.listarHistorico(id)
    }).subscribe({
      next: ({ chamado, historico }) => {
        this.chamado = chamado;
        this.historico = historico;
        this.carregando = false;
        this.salvando = false;
      },
      error: (error: HttpErrorResponse) => {
        this.salvando = false;
        this.mostrarErro(error);
      }
    });
  }

  private mostrarErro(error: HttpErrorResponse): void {
    const apiError = error.error as Partial<ApiError> | null;
    this.erro = apiError?.mensagem ?? error.message;
    this.carregando = false;
  }
}
