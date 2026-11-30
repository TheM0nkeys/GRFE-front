import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CriarUsuarioRequest,
  RedefinirSenhaUsuarioRequest,
  UsuarioAdmin
} from '../models/usuario-admin';
import { API_BASE_URL } from './api.config';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly apiUrl = `${API_BASE_URL}/usuarios`;

  constructor(private readonly http: HttpClient) {}

  listar(): Observable<UsuarioAdmin[]> {
    return this.http.get<UsuarioAdmin[]>(this.apiUrl);
  }

  criar(dados: CriarUsuarioRequest): Observable<UsuarioAdmin> {
    return this.http.post<UsuarioAdmin>(this.apiUrl, dados);
  }

  redefinirSenha(id: number, dados: RedefinirSenhaUsuarioRequest): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${id}/senha`, dados);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
