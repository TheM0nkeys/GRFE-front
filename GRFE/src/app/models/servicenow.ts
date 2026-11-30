export interface ServiceNowIncidentRequest {
  short_description: string;
  description?: string;
  impact?: string;
  urgency?: string;
}

export interface ServiceNowIncident {
  sys_id: string;
  number: string;
  short_description: string;
  description: string;
  impact: string;
  urgency: string;
  state: string;
}

export interface ServiceNowIncidentResponse {
  result: ServiceNowIncident;
}

export interface ServiceNowIncidentLookup {
  disponivel: boolean;
  sysId: string | null;
  numero: string | null;
  descricaoResumida: string | null;
  descricao: string | null;
  estado: string | null;
  impacto: string | null;
  urgencia: string | null;
}
