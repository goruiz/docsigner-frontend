import { Environment } from './environment.model';

export const environment: Environment = {
  production: false,
  name: 'development',
  apiBaseUrl: 'https://localhost:7164/Gestion',
  apiNativaBaseUrl: 'https://localhost:7164/api/docsigner',
  currentUserEmail: 'admin@docsigner.example',
};
