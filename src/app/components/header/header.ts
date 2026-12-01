import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { UserMenuComponent } from '../user-menu/user-menu';
import { ApiService } from '../../services/api.service';
import { SessaoService } from '../../services/sessao.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    CommonModule,
    UserMenuComponent
  ],
  templateUrl: './header.html',
  styleUrl: './header.css'
})
export class HeaderComponent implements OnInit {

  userMenuOpen = false;

  // foto do usuário (null = mostra o ícone padrão)
  avatarUrl: string | null = null;

  // painel de notificações
  notificacoesAbertas = false;
  notificacoes: any[] = [];
  naoLidas = 0;

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {

    this.carregarAvatar();
    this.carregarNotificacoes();

    // recarrega a foto ao trocar de tela
    this.router.events
      .pipe(filter(evento => evento instanceof NavigationEnd))
      .subscribe(() => {
        this.carregarAvatar();
        this.carregarNotificacoes();
      });

  }

  carregarAvatar(): void {

    const usuario = SessaoService.usuario();

    if (!usuario) {
      this.avatarUrl = null;
      return;
    }

    this.apiService.obterMeuPerfil(usuario.id).subscribe({

      next: perfil => {
        this.avatarUrl = perfil.avatar ?? null;
      },

      error: () => {
        this.avatarUrl = null;
      }

    });

  }

  carregarNotificacoes(): void {

    if (!SessaoService.usuario()) {
      return;
    }

    this.apiService.listarNotificacoes().subscribe({

      next: itens => {
        this.notificacoes = itens.map(item => ({
          id: item.id,
          mensagem: item.mensagem,
          status: item.status,
          dataUltimaAcao: item.dataUltimaAcao
        }));
        this.naoLidas = this.notificacoes.filter(n => n.status === 'nao lida').length;
      },

      error: erro => console.error('Erro ao buscar notificações:', erro)

    });

  }

  toggleNotificacoes(event: MouseEvent): void {
    event.stopPropagation();
    this.userMenuOpen = false;
    this.notificacoesAbertas = !this.notificacoesAbertas;
    if (this.notificacoesAbertas) {
      this.carregarNotificacoes();
    }
  }

  fecharNotificacoes(): void {
    this.notificacoesAbertas = false;
  }

  marcarComoLida(n: any): void {

    if (n.status === 'lida') {
      return;
    }

    this.apiService.lerNotificacao(n.id).subscribe({

      next: () => {
        n.status = 'lida';
        this.naoLidas = this.notificacoes.filter(x => x.status === 'nao lida').length;
      },

      error: erro => console.error('Erro ao marcar notificação:', erro)

    });

  }

  tempo(data: string): string {

    if (!data) {
      return '';
    }

    const minutos = Math.floor((Date.now() - new Date(data).getTime()) / 60000);

    if (minutos < 1) return 'agora';
    if (minutos < 60) return minutos + (minutos === 1 ? ' minuto atrás' : ' minutos atrás');

    const horas = Math.floor(minutos / 60);

    if (horas < 24) return horas + (horas === 1 ? ' hora atrás' : ' horas atrás');

    const dias = Math.floor(horas / 24);

    return dias + (dias === 1 ? ' dia atrás' : ' dias atrás');

  }

  toggleUserMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.notificacoesAbertas = false;
    this.userMenuOpen = !this.userMenuOpen;
  }

  fecharUserMenu(): void {
    this.userMenuOpen = false;
  }

  irParaInicio(): void {
    this.router.navigate(['/']);
  }

  irParaBuscarUsuarios(): void {
    this.router.navigate(['/buscar-usuarios']);
  }

  irParaCalendario(): void {
    this.router.navigate(['/calendario']);
  }
}