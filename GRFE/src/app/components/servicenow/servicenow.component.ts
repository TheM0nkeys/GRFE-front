import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiError } from '../../models/api-error';
import {
  ServiceNowIncidentLookup,
  ServiceNowIncidentRequest
} from '../../models/servicenow';
import { ServiceNowService } from '../../service/service-now.service';

@Component({
  selector: 'app-servicenow',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './servicenow.component.html',
  styleUrl: './servicenow.component.scss'
})
export class ServiceNowComponent {
  numeroConsulta = '';
  incidente: ServiceNowIncidentLookup | null = null;

  novoIncidente: ServiceNowIncidentRequest = {
    short_description: '',
    description: '',
    impact: '3',
    urgency: '3'
  };

  edicaoIncidente: ServiceNowIncidentRequest = {
    short_description: '',
    description: '',
    impact: '3',
    urgency: '3'
  };

  consultando = false;
  criando = false;
  atualizando = false;
  erro = '';
  sucesso = '';

  constructor(private readonly serviceNowService: ServiceNowService) {}

  consultar(): void {
    const numero = this.numeroConsulta.trim().toUpperCase();
    this.limparMensagens();
    this.incidente = null;

    if (!/^INC\d+$/.test(numero)) {
      this.erro = 'Informe um número no formato INC seguido de dígitos, por exemplo INC0010001.';
      return;
    }

    this.numeroConsulta = numero;
    this.consultando = true;
    this.serviceNowService.consultarIncidente(numero).subscribe({
      next: (incidente) => {
        this.consultando = false;
        this.incidente = incidente;

        if (!incidente.disponivel) {
          this.erro = 'A integração com o ServiceNow está indisponível no momento.';
          return;
        }

        this.edicaoIncidente = {
          short_description: incidente.descricaoResumida ?? '',
          description: incidente.descricao ?? '',
          impact: incidente.impacto ?? '3',
          urgency: incidente.urgencia ?? '3'
        };
      },
      error: (error: HttpErrorResponse) => {
        this.consultando = false;
        this.mostrarErro(error);
      }
    });
  }

  criar(): void {
    this.limparMensagens();
    if (!this.novoIncidente.short_description.trim()) {
      this.erro = 'Informe a descrição resumida do incidente.';
      return;
    }

    const dados = this.normalizarRequest(this.novoIncidente);
    this.criando = true;
    this.serviceNowService.criarIncidente(dados).subscribe({
      next: ({ result }) => {
        this.criando = false;
        this.sucesso = `Incidente ${result.number} criado no ServiceNow.`;
        this.numeroConsulta = result.number;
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
        this.edicaoIncidente = {
          short_description: result.short_description ?? '',
          description: result.description ?? '',
          impact: result.impact ?? '3',
          urgency: result.urgency ?? '3'
        };
        this.novoIncidente = {
          short_description: '',
          description: '',
          impact: '3',
          urgency: '3'
        };
      },
      error: (error: HttpErrorResponse) => {
        this.criando = false;
        this.mostrarErro(error);
      }
    });
  }

  atualizar(): void {
    this.limparMensagens();
    const sysId = this.incidente?.sysId;

    if (!sysId) {
      this.erro = 'Consulte um incidente antes de editar.';
      return;
    }
    if (!this.edicaoIncidente.short_description.trim()) {
      this.erro = 'Informe a descrição resumida do incidente.';
      return;
    }

    const dados = this.normalizarRequest(this.edicaoIncidente);
    this.atualizando = true;
    this.serviceNowService.atualizarIncidente(sysId, dados).subscribe({
      next: ({ result }) => {
        this.atualizando = false;
        this.sucesso = `Incidente ${result.number} atualizado no ServiceNow.`;
        this.numeroConsulta = result.number;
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
        this.edicaoIncidente = {
          short_description: result.short_description ?? '',
          description: result.description ?? '',
          impact: result.impact ?? '3',
          urgency: result.urgency ?? '3'
        };
      },
      error: (error: HttpErrorResponse) => {
        this.atualizando = false;
        this.mostrarErro(error);
      }
    });
  }

  private normalizarRequest(dados: ServiceNowIncidentRequest): ServiceNowIncidentRequest {
    return {
      short_description: dados.short_description.trim(),
      description: dados.description?.trim() || '',
      impact: dados.impact || '3',
      urgency: dados.urgency || '3'
    };
  }

  private mostrarErro(error: HttpErrorResponse): void {
    const apiError = error.error as Partial<ApiError> | null;
    this.erro = apiError?.mensagem ?? error.message ?? 'Não foi possível concluir a operação.';
  }

  private limparMensagens(): void {
    this.erro = '';
    this.sucesso = '';
  }
}
