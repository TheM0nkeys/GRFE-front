import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../../../models/api-error';
import { Escala } from '../../../models/Escala';
import { EscalaService } from '../../../service/escala.service';

interface EscalaAgrupada {
  dataHoraInicio: string;
  dataHoraFim: string;
  especialidadeNome: string;
  funcionarios: string[];
}

@Component({
  selector: 'app-escala-comum',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './escala-comum.component.html',
  styleUrl: './escala-comum.component.scss'
})
export class EscalaComumComponent {
  escalas: Escala[] = [];
  carregando = false;
  erro = '';

  get escalasAgrupadas(): EscalaAgrupada[] {
    const grupos = new Map<string, EscalaAgrupada>();
    for (const escala of this.escalas) {
      const chave = JSON.stringify([
        escala.especialidadeId,
        escala.dataHoraInicio,
        escala.dataHoraFim
      ]);
      const grupo = grupos.get(chave);
      if (grupo) {
        if (!grupo.funcionarios.includes(escala.funcionarioNome)) {
          grupo.funcionarios.push(escala.funcionarioNome);
        }
      } else {
        grupos.set(chave, {
          dataHoraInicio: escala.dataHoraInicio,
          dataHoraFim: escala.dataHoraFim,
          especialidadeNome: escala.especialidadeNome,
          funcionarios: [escala.funcionarioNome]
        });
      }
    }
    return [...grupos.values()];
  }

  constructor(private readonly escalaService: EscalaService) {}

  ngOnInit(): void {
    this.carregarEscalas();
  }

  carregarEscalas(): void {
    this.carregando = true;
    this.erro = '';
    this.escalaService.listar().subscribe({
      next: (escalas) => {
        this.escalas = escalas;
        this.carregando = false;
      },
      error: (error: HttpErrorResponse) => {
        const apiError = error.error as Partial<ApiError> | null;
        this.erro = apiError?.mensagem ?? error.message;
        this.carregando = false;
      }
    });
  }
}
