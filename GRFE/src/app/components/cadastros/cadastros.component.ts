import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin, Observable } from 'rxjs';
import { ApiError } from '../../models/api-error';
import { Departamento, DepartamentoRequest } from '../../models/departamento';
import { Divisao } from '../../models/divisao';
import { Especialidade, EspecialidadeRequest } from '../../models/especialidade';
import { Escala, EscalaRequest } from '../../models/Escala';
import { Funcionario, FuncionarioRequest } from '../../models/funcionario';
import { CadastroService } from '../../service/cadastro-service.service';
import { EscalaService } from '../../service/escala.service';
import { FuncionarioService } from '../../service/funcionario.service';
import { AuthService } from '../../service/auth.service';
import { EscolhaDropdownComponent } from '../conteudoComplementar/escolha-dropdown/escolha-dropdown.component';

type AbaCadastro = 'divisoes' | 'departamentos' | 'especialidades' | 'funcionarios' | 'escalas';
type OpcaoCadastro = Divisao | Departamento | Especialidade | Funcionario;
type RegistroCadastro = OpcaoCadastro | Escala;

@Component({
  selector: 'app-cadastros',
  standalone: true,
  imports: [CommonModule, FormsModule, EscolhaDropdownComponent],
  templateUrl: './cadastros.component.html',
  styleUrl: './cadastros.component.scss'
})
export class CadastrosComponent implements OnInit {
  aba: AbaCadastro = 'divisoes';
  carregando = false;
  erro = '';
  podeManipular = false;
  readonly ehAdmin: boolean;
  editandoId: number | null = null;
  divisoes: Divisao[] = [];
  departamentos: Departamento[] = [];
  especialidades: Especialidade[] = [];
  escalas: Escala[] = [];
  funcionarios: Funcionario[] = [];
  funcionario: FuncionarioRequest = {
    nome: '',
    matricula: '',
    email: '',
    especialidadeIds: []
  };
  funcionarioVinculosIndeterminados: string[] = [];
  funcionariosSelecionadosIds: number[] = [];
  nome = '';
  descricao = '';
  divisaoId: number | null = null;
  departamentoId: number | null = null;
  escala: EscalaRequest = {
    dataHoraInicio: '',
    dataHoraFim: '',
    especialidadeId: 0,
    funcionarioId: 0
  };

  get departamentosDisponiveis(): Departamento[] {
    return this.divisaoId === null
      ? this.departamentos
      : this.departamentos.filter((departamento) => departamento.divisaoId === this.divisaoId);
  }

  get funcionariosParaEscala(): Funcionario[] {
    const especialidade = this.especialidades.find((item) => item.id === this.escala.especialidadeId);
    return especialidade
      ? this.funcionarios.filter((funcionario) => funcionario.especialidades.includes(especialidade.nome))
      : this.funcionarios;
  }

  get departamentoTemEspecialidades(): boolean {
    return this.editandoId !== null
      && this.especialidades.some((especialidade) => especialidade.departamentoId === this.editandoId);
  }

  constructor(
    private readonly cadastroService: CadastroService,
    private readonly escalaService: EscalaService,
    private readonly funcionarioService: FuncionarioService,
    authService: AuthService
  ) {
    this.ehAdmin = authService.ehAdmin();
    this.podeManipular = this.ehAdmin;
  }

  ngOnInit(): void {
    this.carregarTudo();
  }

  carregarTudo(): void {
    this.carregando = true;
    this.erro = '';
    forkJoin({
      divisoes: this.cadastroService.listarDivisoes(),
      departamentos: this.cadastroService.listarDepartamentos(),
      especialidades: this.cadastroService.listarEspecialidades(),
      escalas: this.escalaService.listar(),
      funcionarios: this.funcionarioService.listar()
    }).subscribe({
      next: (dados) => {
        this.divisoes = dados.divisoes;
        this.departamentos = dados.departamentos;
        this.especialidades = dados.especialidades;
        this.escalas = dados.escalas;
        this.funcionarios = dados.funcionarios;
        this.carregando = false;
      },
      error: (error: HttpErrorResponse) => this.mostrarErro(error)
    });
  }

  salvar(): void {
    this.erro = '';
    if (!this.podeManipular) {
      this.erro = 'Seu perfil não pode manipular estes cadastros.';
      return;
    }

    if (this.aba === 'escalas') {
      const inicio = this.formatarDataHora(this.escala.dataHoraInicio);
      const fim = this.formatarDataHora(this.escala.dataHoraFim);
      const especialidade = this.especialidades.find((item) => item.id === this.escala.especialidadeId);
      if (!inicio || !fim || fim <= inicio) {
        this.erro = 'A data e hora final da escala deve ser posterior à inicial.';
        return;
      }
      const funcionariosSelecionados = this.funcionariosSelecionadosIds
        .map((id) => this.funcionarios.find((item) => item.id === id))
        .filter((funcionario): funcionario is Funcionario => funcionario !== undefined);
      if (!especialidade || !funcionariosSelecionados.length
        || funcionariosSelecionados.length !== this.funcionariosSelecionadosIds.length
        || funcionariosSelecionados.some((funcionario) => !funcionario.especialidades.includes(especialidade.nome))) {
        this.erro = 'Selecione ao menos um funcionário que possua a especialidade da escala.';
        return;
      }
      const sobreposicao = funcionariosSelecionados.some((funcionario) =>
        this.escalas.some((existente) => {
          if (existente.id === this.editandoId
            || existente.especialidadeId !== this.escala.especialidadeId
            || existente.dataHoraInicio >= fim
            || existente.dataHoraFim <= inicio) {
            return false;
          }

          const mesmoPeriodo = existente.dataHoraInicio === inicio && existente.dataHoraFim === fim;
          return !mesmoPeriodo || existente.funcionarioId === funcionario.id;
        })
      );
      if (sobreposicao) {
        this.erro = 'Um dos funcionários selecionados já possui uma escala sobreposta para esta especialidade.';
        return;
      }

      const operacoes = funcionariosSelecionados.map((funcionario, indice) => {
        const dadosEscala: EscalaRequest = {
          ...this.escala,
          dataHoraInicio: inicio,
          dataHoraFim: fim,
          funcionarioId: funcionario.id
        };
        return this.editandoId !== null && indice === 0
          ? this.escalaService.atualizar(this.editandoId, dadosEscala)
          : this.escalaService.criar(dadosEscala);
      });
      const operacao = operacoes.length === 1 ? operacoes[0] : forkJoin(operacoes);
      this.executarCrud(operacao);
      return;
    }

    if (this.aba === 'funcionarios') {
      if (this.funcionarioVinculosIndeterminados.length) {
        this.erro = 'Não é possível salvar este funcionário porque não foi possível identificar os IDs de todas as especialidades vinculadas. O backend precisa retornar especialidadeIds para permitir a edição segura.';
        return;
      }

      const dados: FuncionarioRequest = {
        nome: this.funcionario.nome.trim(),
        matricula: this.funcionario.matricula.trim(),
        email: this.funcionario.email?.trim() || undefined,
        especialidadeIds: [...this.funcionario.especialidadeIds]
      };
      if (!dados.nome || !dados.matricula || !dados.especialidadeIds.length) {
        this.erro = 'Informe nome, matrícula e ao menos uma especialidade para o funcionário.';
        return;
      }
      const operacao = this.editandoId === null
        ? this.funcionarioService.criar(dados)
        : this.funcionarioService.atualizar(this.editandoId, dados);
      this.executarCrud(operacao);
      return;
    }

    if (this.aba === 'divisoes') {
      const dados = { nome: this.nome };
      const operacao = this.editandoId === null
        ? this.cadastroService.criarDivisao(dados)
        : this.cadastroService.atualizarDivisao(this.editandoId, dados);
      this.executarCrud(operacao);
      return;
    }

    if (this.aba === 'departamentos') {
      const dados: DepartamentoRequest = {
        nome: this.nome,
        divisaoId: this.divisaoId ?? 0
      };
      const operacao = this.editandoId === null
        ? this.cadastroService.criarDepartamento(dados)
        : this.cadastroService.atualizarDepartamento(this.editandoId, dados);
      this.executarCrud(operacao);
      return;
    }

    const dados: EspecialidadeRequest = {
      nome: this.nome,
      descricao: this.descricao,
      divisaoId: this.divisaoId ?? 0,
      departamentoId: this.departamentoId ?? 0
    };
    const operacao = this.editandoId === null
      ? this.cadastroService.criarEspecialidade(dados)
      : this.cadastroService.atualizarEspecialidade(this.editandoId, dados);
    this.executarCrud(operacao);
  }

  editar(item: RegistroCadastro): void {
    this.editandoId = item.id;
    if ('dataHoraInicio' in item) {
      this.aba = 'escalas';
      this.escala = {
        dataHoraInicio: item.dataHoraInicio.slice(0, 16),
        dataHoraFim: item.dataHoraFim.slice(0, 16),
        especialidadeId: item.especialidadeId,
        funcionarioId: item.funcionarioId
      };
      this.funcionariosSelecionadosIds = [item.funcionarioId];
      return;
    }

    if ('matricula' in item) {
      this.aba = 'funcionarios';
      const vinculos = this.resolverEspecialidadesFuncionario(item);
      this.funcionario = {
        nome: item.nome,
        matricula: item.matricula,
        email: item.email ?? '',
        especialidadeIds: vinculos.ids
      };
      this.funcionarioVinculosIndeterminados = vinculos.indeterminadas;
      return;
    }

    this.nome = item.nome;
    if ('departamentoId' in item) {
      this.aba = 'especialidades';
      this.descricao = item.descricao ?? '';
      this.divisaoId = item.divisaoId;
      this.departamentoId = item.departamentoId;
      return;
    }

    if ('divisaoId' in item) {
      this.aba = 'departamentos';
      this.divisaoId = item.divisaoId;
    } else {
      this.aba = 'divisoes';
    }
  }

  excluir(item: RegistroCadastro): void {
    if (!this.podeManipular) {
      this.erro = 'Somente administradores podem excluir registros.';
      return;
    }

    const operacao = 'dataHoraInicio' in item
      ? this.escalaService.excluir(item.id)
      : 'matricula' in item
        ? this.funcionarioService.excluir(item.id)
        : this.aba === 'divisoes'
          ? this.cadastroService.excluirDivisao(item.id)
          : this.aba === 'departamentos'
            ? this.cadastroService.excluirDepartamento(item.id)
            : this.cadastroService.excluirEspecialidade(item.id);
    this.executarCrud(operacao);
  }

  private formatarDataHora(valor: string): string {
    if (!valor) {
      return '';
    }

    return valor.length === 16 ? `${valor}:00` : valor;
  }

  alterarDivisao(divisaoId: number | null): void {
    this.divisaoId = divisaoId;
    if (this.departamentos.find((departamento) => departamento.id === this.departamentoId)?.divisaoId !== divisaoId) {
      this.departamentoId = null;
    }
  }

  trocarAba(aba: AbaCadastro): void {
    this.aba = aba;
    this.cancelar();
  }

  cancelar(): void {
    this.editandoId = null;
    this.nome = '';
    this.descricao = '';
    this.divisaoId = null;
    this.departamentoId = null;
    this.funcionario = {
      nome: '',
      matricula: '',
      email: '',
      especialidadeIds: []
    };
    this.funcionarioVinculosIndeterminados = [];
    this.escala = {
      dataHoraInicio: '',
      dataHoraFim: '',
      especialidadeId: 0,
      funcionarioId: 0
    };
    this.funcionariosSelecionadosIds = [];
  }

  alterarEspecialidadeEscala(id: number | null): void {
    this.escala.especialidadeId = id ?? 0;
    this.funcionariosSelecionadosIds = [];
    this.escala.funcionarioId = 0;
  }

  alterarFuncionarioEscala(id: number, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }

    const ids = new Set(this.funcionariosSelecionadosIds);
    if (event.target.checked) {
      ids.add(id);
    } else {
      ids.delete(id);
    }
    this.funcionariosSelecionadosIds = [...ids];
  }

  alterarEspecialidadeFuncionario(id: number, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }

    const ids = new Set(this.funcionario.especialidadeIds);
    if (event.target.checked) {
      ids.add(id);
    } else {
      ids.delete(id);
    }
    this.funcionario = { ...this.funcionario, especialidadeIds: [...ids] };
  }

  private resolverEspecialidadesFuncionario(funcionario: Funcionario): { ids: number[]; indeterminadas: string[] } {
    if (funcionario.especialidadeIds) {
      return { ids: [...funcionario.especialidadeIds], indeterminadas: [] };
    }

    const ids: number[] = [];
    const indeterminadas: string[] = [];
    for (const nome of funcionario.especialidades) {
      const correspondentes = this.especialidades.filter((especialidade) => especialidade.nome === nome);
      if (correspondentes.length === 1) {
        ids.push(correspondentes[0].id);
      } else {
        indeterminadas.push(nome);
      }
    }
    return { ids, indeterminadas };
  }

  private executarCrud(operacao: Observable<unknown>): void {
    operacao.subscribe({
      next: () => {
        this.cancelar();
        this.carregarTudo();
      },
      error: (error: HttpErrorResponse) => this.mostrarErro(error)
    });
  }

  private mostrarErro(error: HttpErrorResponse): void {
    this.carregando = false;
    const apiError = error.error as Partial<ApiError> | null;
    this.erro = apiError?.mensagem ?? error.message;
  }
}
