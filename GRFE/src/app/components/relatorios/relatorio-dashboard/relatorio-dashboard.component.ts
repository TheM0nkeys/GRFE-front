import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiError } from '../../../models/api-error';
import { RelatorioAcionamentos } from '../../../models/relatorio';
import { RelatorioService } from '../../../service/relatorio.service';

type TipoRelatorio = 'semanal' | 'mensal' | 'periodo';

@Component({
  selector: 'app-relatorio-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './relatorio-dashboard.component.html',
  styleUrl: './relatorio-dashboard.component.scss'
})
export class RelatorioDashboardComponent implements OnInit {
  relatorio: RelatorioAcionamentos | null = null;
  tipoRelatorio: TipoRelatorio = 'semanal';
  dataInicio = '';
  dataFim = '';
  carregando = false;
  erro = '';

  constructor(private readonly relatorioService: RelatorioService) {}

  ngOnInit(): void {
    this.carregar('semanal');
  }

  carregar(tipoRelatorio: TipoRelatorio): void {
    this.tipoRelatorio = tipoRelatorio;
    this.erro = '';
    if (tipoRelatorio === 'periodo') {
      if (!this.dataInicio || !this.dataFim) {
        this.erro = 'Informe a data inicial e a data final.';
        return;
      }
      if (this.dataInicio > this.dataFim) {
        this.erro = 'A data final deve ser igual ou posterior à data inicial.';
        return;
      }
    }

    this.carregando = true;

    const requisicao = tipoRelatorio === 'semanal'
      ? this.relatorioService.obterSemanal()
      : tipoRelatorio === 'mensal'
        ? this.relatorioService.obterMensal()
        : this.relatorioService.obterPorPeriodo(
          this.formatarDataHora(this.dataInicio),
          this.formatarDataHora(this.dataFim)
        );

    requisicao.subscribe({
      next: (relatorio) => {
        this.relatorio = relatorio;
        this.carregando = false;
      },
      error: (error: HttpErrorResponse) => {
        const apiError = error.error as Partial<ApiError> | null;
        this.erro = apiError?.mensagem ?? error.message;
        this.carregando = false;
      }
    });
  }

  itensPorTotal(dados: Record<string, number>): { nome: string; total: number }[] {
    return Object.entries(dados)
      .map(([nome, total]) => ({ nome, total }))
      .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome));
  }

  larguraBarra(total: number, dados: Record<string, number>): number {
    const maiorTotal = Math.max(...Object.values(dados), 0);
    return maiorTotal ? Math.max((total / maiorTotal) * 100, 4) : 0;
  }

  private formatarDataHora(valor: string): string {
    return valor.length === 16 ? `${valor}:00` : valor;
  }
}
