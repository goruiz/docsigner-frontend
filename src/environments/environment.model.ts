/** Contrato de configuración de entorno. Todas las variantes de `environment*.ts` lo implementan. */
export interface Environment {
  /** Indica si es un build de producción. */
  readonly production: boolean;
  /** Nombre del entorno (solo informativo). */
  readonly name: 'local' | 'development' | 'qa' | 'production';
  /**
   * URL base de la API de DocSigner, incluyendo el prefijo `/Gestion` y SIN barra final.
   * Ej.: `https://api.docsigner.example/Gestion`.
   */
  readonly apiBaseUrl: string;
  /**
   * URL base de la API nativa (`/api/docsigner`), SIN barra final. La usa la página pública de firma.
   * Ej.: `https://api.docsigner.example/api/docsigner`.
   */
  readonly apiNativaBaseUrl: string;
  /**
   * Email de respaldo cuando no hay usuario en sesión (solo lo usan las pruebas).
   * Punto de integración: ver `CurrentUserService`.
   */
  readonly currentUserEmail: string;
}
