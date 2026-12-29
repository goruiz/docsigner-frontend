import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { AuthService, MenuSesion } from '../core/auth/auth.service';
import { PermissionsService } from '../core/permissions/permissions.service';
import { CurrentUserService } from '../core/user/current-user.service';
import { TOAST_KEY } from '../shared/notifications/notification.service';

interface NavGroup {
  label: string;
  items: readonly MenuSesion[];
}

/** Si el menú no se puede cargar, queda la única opción que tienen todos los perfiles. */
const MENU_MINIMO: MenuSesion[] = [
  {
    descripcion: 'Consulta de Solicitudes',
    icono: 'pi pi-search',
    ruta: '/visualizador-solicitudes-docsigner',
  },
];

/** Reparte las opciones en las secciones de la barra lateral. */
function agrupar(menu: MenuSesion[]): NavGroup[] {
  const esDeSolicitudes = (m: MenuSesion) => m.ruta.includes('solicitud');
  return [
    { label: 'Solicitudes', items: menu.filter(esDeSolicitudes) },
    { label: 'Administración', items: menu.filter((m) => !esDeSolicitudes(m)) },
  ].filter((grupo) => grupo.items.length > 0);
}

/**
 * Shell: barra lateral (en móvil, barra superior + navegación inferior) con la marca, la navegación por
 * secciones, el usuario actual y el toast/confirmación globales.
 */
@Component({
  selector: 'app-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ToastModule, ConfirmDialogModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent implements OnInit {
  private readonly permissions = inject(PermissionsService);
  private readonly currentUser = inject(CurrentUserService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly toastKey = TOAST_KEY;
  protected readonly email = this.currentUser.email;
  protected readonly inicial = (this.email.trim()[0] ?? '?').toUpperCase();

  /** `null` mientras se consultan los permisos. */
  private readonly esAdmin = signal<boolean | null>(null);

  protected readonly rol = computed(() => {
    const admin = this.esAdmin();
    return admin === null ? '' : admin ? 'Administrador' : 'Usuario';
  });

  protected readonly grupos = signal<NavGroup[]>([]);

  protected cerrarSesion(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }

  ngOnInit(): void {
    this.permissions.resolveAccess().subscribe((access) => this.esAdmin.set(access.isAdmin));
    this.auth.menu().subscribe({
      next: (menu) => this.grupos.set(agrupar(menu)),
      error: () => this.grupos.set(agrupar(MENU_MINIMO)),
    });
  }
}
