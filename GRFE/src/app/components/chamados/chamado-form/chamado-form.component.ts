import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiError } from '../../../models/api-error';
import { Chamado, ChamadoRequest } from '../../../models/chamado';
import { Escala } from '../../../models/Escala';
import { Especialidade } from '../../../models/especialidade';
import { ServiceNowIncidentLookup } from '../../../models/servicenow';
import { ChamadoService } from '../../../service/chamado.service';
import { CadastroService } from '../../../service/cadastro-service.service';
import { EscalaService } from '../../../service/escala.service';
import { ServiceNowService } from '../../../service/service-now.service';
import { AuthService } from '../../../service/auth.service';
import { UsuarioService } from '../../../service/usuario.service';

@Component({
  selector: 'app-chamado-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './chamado-form.component.html',
  styleUrl: './chamado-form.component.scss'
})
export class ChamadoFormComponent implements OnInit {
  readonly id: number | null;
  readonly editando: boolean;
  especialidades: Especialidade[] = [];
  escalas: Escala[] = [];
  dataHoraAcionamento = '';
  especialidadeId: number | null = null;
  usuarioResponsavelId: number | null = null;
  usuarioResponsavelNome = '';
  motivo = '';
  numeroIncidente = '';
  status: Chamado['status'] = 'ABERTO';
  incidente: ServiceNowIncidentLookup | null = null;
  erro = '';
  carregando = false;
  salvando = false;
  integrando = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly chamadoService: ChamadoService,
    private readonly cadastroService: CadastroService,
    private readonly escalaService: EscalaService,
    private readonly serviceNowService: ServiceNowService,
    private readonly usuarioService: UsuarioService,
    private readonly authService: AuthService
  ) {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.id = Number.isInteger(id) && id > 0 ? id : null;
    this.editando = this.id !== null;
  }

  ngOnInit(): void {
    this.carregando = true;
    this.usuarioResponsavelNome = this.authService.obterLogin() ?? '';
    forkJoin({
      especialidades: this.cadastroService.listarEspecialidades(),
      escalas: this.escalaService.listar()
    }).subscribe({
      next: ({ especialidades, escalas }) => {
        this.especialidades = especialidades;
        this.escalas = escalas;
        if (this.id === null) {
          this.identificarUsuarioResponsavel();
          return;
        }

        this.chamadoService.obter(this.id).subscribe({
          next: (chamado) => {
            this.dataHoraAcionamento = chamado.dataHoraAcionamento.slice(0, 16);
            this.especialidadeId = chamado.especialidadeId;
            this.usuarioResponsavelId = chamado.usuarioResponsavelId;
            this.usuarioResponsavelNome = chamado.usuarioResponsavelNome;
            this.motivo = chamado.motivo;
            this.numeroIncidente = chamado.numeroIncidente ?? '';
            this.status = chamado.status;
            this.carregando = false;
          },
          error: (error: HttpErrorResponse) => this.mostrarErro(error)
        });
      },
      error: (error: HttpErrorResponse) => this.mostrarErro(error)
    });
  }

  get escalasElegiveis(): Escala[] {
    const momento = this.formatarDataHora(this.dataHoraAcionamento);
    if (!this.especialidadeId || !momento) {
      return [];
    }

    return this.escalas.filter((escala) =>
      escala.especialidadeId === this.especialidadeId
      && escala.dataHoraInicio <= momento
      && momento < escala.dataHoraFim
    );
  }

  salvar(): void {
    this.erro = '';
    if (!this.dataHoraAcionamento || !this.especialidadeId || !this.motivo.trim()) {
      this.erro = 'Preencha a data/hora, a especialidade e o motivo do chamado.';
      return;
    }
    if (this.numeroIncidente.trim() && !/^INC\d+$/.test(this.numeroIncidente.trim())) {
      this.erro = 'O número do incidente deve seguir o formato INC seguido de dígitos.';
      return;
    }
    if (this.editando && this.status === 'FECHADO') {
      this.erro = 'Chamados fechados são somente leitura.';
      return;
    }
    if (!this.usuarioResponsavelId) {
      this.erro = 'Não foi possível identificar o usuário responsável pelo chamado. Saia e entre novamente antes de tentar outra vez.';
      return;
    }

    const escala = this.escalasElegiveis[0];
    if (!escala) {
      this.erro = 'Não há plantonista escalado para esta especialidade na data e hora selecionadas.';
      return;
    }

    const dados: ChamadoRequest = {
      dataHoraAcionamento: this.formatarDataHora(this.dataHoraAcionamento),
      especialidadeId: this.especialidadeId,
      plantonistaId: escala.funcionarioId,
      usuarioResponsavelId: this.usuarioResponsavelId,
      motivo: this.motivo.trim(),
      numeroIncidente: this.numeroIncidente.trim() || null,
      status: this.editando ? this.status : 'ABERTO'
    };

    this.salvando = true;
    const requisicao = this.id === null
      ? this.chamadoService.criar(dados)
      : this.chamadoService.atualizar(this.id, dados);
    requisicao.subscribe({
      next: (chamado) => {
        this.salvando = false;
        void this.router.navigate(['/navbar/chamados', chamado.id]);
      },
      error: (error: HttpErrorResponse) => {
        this.salvando = false;
        this.mostrarErro(error);
      }
    });
  }

  criarIncidente(): void {
    this.erro = '';
    this.incidente = null;
    this.integrando = true;
    this.serviceNowService.criarIncidente({
      short_description: this.motivo.trim(),
      description: this.motivo.trim()
    }).subscribe({
      next: ({ result }) => {
        this.numeroIncidente = result.number;
        this.incidente = {
          disponivel: true,
          sysId: result.sys_id,
          numero: result.number,
          descricaoResumida: result.short_description,
          descricao: result.description,
          estado: result.state,
          impacto: result.impact,
          urgencia: result.urgency
        };
        this.integrando = false;
      },
      error: (error: HttpErrorResponse) => {
        this.integrando = false;
        this.mostrarErro(error);
      }
    });
  }

  consultarIncidente(): void {
    this.erro = '';
    this.incidente = null;
    this.integrando = true;
    this.serviceNowService.consultarIncidente(this.numeroIncidente.trim()).subscribe({
      next: (incidente) => {
        this.incidente = incidente;
        if (!incidente.disponivel) {
          this.erro = 'A integração com o ServiceNow está indisponível. Tente novamente mais tarde.';
        }
        this.integrando = false;
      },
      error: (error: HttpErrorResponse) => {
        this.integrando = false;
        this.mostrarErro(error);
      }
    });
  }

  atualizarIncidente(): void {
    const sysId = this.incidente?.sysId;
    if (!sysId || !this.motivo.trim()) {
      return;
    }

    this.erro = '';
    this.integrando = true;
    this.serviceNowService.atualizarIncidente(sysId, {
      short_description: this.motivo.trim(),
      description: this.motivo.trim()
    }).subscribe({
      next: ({ result }) => {
        this.incidente = {
          disponivel: true,
          sysId: result.sys_id,
          numero: result.number,
          descricaoResumida: result.short_description,
          descricao: result.description,
          estado: result.state,
          impacto: result.impact,
          urgencia: result.urgency
        };
        this.integrando = false;
      },
      error: (error: HttpErrorResponse) => {
        this.integrando = false;
        this.mostrarErro(error);
      }
    });
  }

  private formatarDataHora(valor: string): string {
    return valor.length === 16 ? `${valor}:00` : valor;
  }

  private mostrarErro(error: HttpErrorResponse): void {
    const apiError = error.error as Partial<ApiError> | null;
    this.erro = apiError?.mensagem ?? error.message;
    this.carregando = false;
  }

  private identificarUsuarioResponsavel(): void {
    const login = this.authService.obterLogin();
    if (!login) {
      this.carregando = false;
      this.erro = 'Não foi possível identificar o usuário autenticado. Saia e entre novamente.';
      return;
    }

    this.usuarioService.listar().subscribe({
      next: (usuarios) => {
        const usuarioAtual = usuarios.find((usuario) =>
          usuario.login.toLocaleLowerCase() === login.toLocaleLowerCase()
        );
        if (!usuarioAtual) {
          this.erro = 'A conta autenticada não foi encontrada na lista de usuários do backend.';
          this.carregando = false;
          return;
        }

        this.usuarioResponsavelId = usuarioAtual.funcionarioId;
        this.usuarioResponsavelNome = usuarioAtual.funcionarioNome ?? usuarioAtual.login;
        this.carregando = false;
      },
      error: (error: HttpErrorResponse) => this.mostrarErro(error)
    });
  }
}
