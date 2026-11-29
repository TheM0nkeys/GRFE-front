import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiError } from '../../../models/api-error';
import { Chamado, FiltrosChamados, StatusChamado } from '../../../models/chamado';
import { Departamento } from '../../../models/departamento';
import { Divisao } from '../../../models/divisao';
import { Especialidade } from '../../../models/especialidade';
import { Funcionario } from '../../../models/funcionario';
import { CadastroService } from '../../../service/cadastro-service.service';
import { ChamadoService } from '../../../service/chamado.service';
import { FuncionarioService } from '../../../service/funcionario.service';

@Component({
  selector: 'app-chamado-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './chamado-list.component.html',
  styleUrl: './chamado-list.component.scss'
})
export class ChamadoListComponent implements OnInit {
  chamados: Chamado[] = [];
  carregando = false;
  erro = '';
  status: StatusChamado | '' = '';
  divisaoId: number | null = null;
  departamentoId: number | null = null;
  especialidadeId: number | null = null;
  plantonistaId: number | null = null;
  dataInicio = '';
  dataFim = '';
  divisoes: Divisao[] = [];
  departamentos: Departamento[] = [];
  especialidades: Especialidade[] = [];
  funcionarios: Funcionario[] = [];
  pagina = 0;
  tamanhoPagina = 20;
  totalItens = 0;
  totalPaginas = 0;
  readonly tamanhosPagina = [10, 20, 50, 100];

  constructor(
    private readonly chamadoService: ChamadoService,
    private readonly cadastroService: CadastroService,
    private readonly funcionarioService: FuncionarioService
  ) {}

  ngOnInit(): void {
    forkJoin({
      divisoes: this.cadastroService.listarDivisoes(),
      departamentos: this.cadastroService.listarDepartamentos(),
      especialidades: this.cadastroService.listarEspecialidades(),
      funcionarios: this.funcionarioService.listar()
    }).subscribe({
      next: (dados) => {
        this.divisoes = dados.divisoes;
        this.departamentos = dados.departamentos;
        this.especialidades = dados.especialidades;
        this.funcionarios = dados.funcionarios;
        this.carregarChamados();
      },
      error: (error: HttpErrorResponse) => this.mostrarErro(error)
    });
  }

  carregarChamados(): void {
    this.carregando = true;
    this.erro = '';
    this.chamadoService.listarPaginado(this.obterFiltros(), this.pagina, this.tamanhoPagina).subscribe({
      next: (resposta) => {
        this.chamados = resposta.body ?? [];
        this.totalItens = Number(resposta.headers.get('X-Total-Count') ?? this.chamados.length);
        this.totalPaginas = Number(resposta.headers.get('X-Total-Pages') ?? 1);
        this.carregando = false;
      },
      error: (error: HttpErrorResponse) => {
        const apiError = error.error as Partial<ApiError> | null;
        this.erro = apiError?.mensagem ?? error.message;
        this.carregando = false;
      }
    });
  }

  filtrar(): void {
    if (this.dataInicio && this.dataFim && this.dataInicio > this.dataFim) {
      this.erro = 'A data final deve ser igual ou posterior à data inicial.';
      return;
    }

    this.pagina = 0;
    this.carregarChamados();
  }

  alterarDivisao(): void {
    this.departamentoId = null;
  }

  get departamentosFiltrados(): Departamento[] {
    return this.divisaoId === null
      ? this.departamentos
      : this.departamentos.filter((departamento) => departamento.divisaoId === this.divisaoId);
  }

  mudarPagina(pagina: number): void {
    if (pagina < 0 || pagina >= this.totalPaginas || pagina === this.pagina) {
      return;
    }

    this.pagina = pagina;
    this.carregarChamados();
  }

  mudarTamanhoPagina(tamanho: number): void {
    this.tamanhoPagina = tamanho;
    this.pagina = 0;
    this.carregarChamados();
  }

  private obterFiltros(): FiltrosChamados {
    return {
      status: this.status || undefined,
      divisaoId: this.divisaoId ?? undefined,
      departamentoId: this.departamentoId ?? undefined,
      especialidadeId: this.especialidadeId ?? undefined,
      plantonistaId: this.plantonistaId ?? undefined,
      dataInicio: this.formatarDataHora(this.dataInicio),
      dataFim: this.formatarDataHora(this.dataFim)
    };
  }

  private formatarDataHora(valor: string): string | undefined {
    if (!valor) {
      return undefined;
    }

    return valor.length === 16 ? `${valor}:00` : valor;
  }

  private mostrarErro(error: HttpErrorResponse): void {
    const apiError = error.error as Partial<ApiError> | null;
    this.erro = apiError?.mensagem ?? error.message;
    this.carregando = false;
  }
}
