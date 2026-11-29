import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { SessaoService } from '../../services/sessao.service';

@Component({
  selector: 'app-perfil-publico',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './perfil-publico.html',
  styleUrl: './perfil-publico.css'
})
export class PerfilPublico implements OnInit {

  nome = '';
  biografia = '';
  links = '';
  avatarUrl: string | null = null;

  // leitura
  lidos = 0;
  lendo = 0;
  concluidos = 0;
  titulos = 0;

  // comunidade
  seguidores = 0;
  seguindo = 0;
  colecoes = 0;
  grupos = 0;

  // publicações
  publicacoes = 0;
  curtidasRecebidas = 0;

  carregando = false;

  constructor(
    private apiService: ApiService,
    private router: Router,
    private changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {

    const usuario = SessaoService.usuario();

    if (!usuario) {
      return;
    }

    this.carregando = true;

    this.apiService.obterPerfilPublico(usuario.id).subscribe({

      next: perfil => {

        this.nome = perfil.nome;
        this.biografia = perfil.biografia ?? '';
        this.links = perfil.links ?? '';
        this.avatarUrl = perfil.avatar ?? null;

        this.lidos = perfil.lidos ?? 0;
        this.lendo = perfil.lendo ?? 0;
        this.concluidos = perfil.concluidos ?? 0;
        this.titulos = perfil.titulos ?? 0;

        this.seguidores = perfil.seguidores ?? 0;
        this.seguindo = perfil.seguindo ?? 0;
        this.colecoes = perfil.colecoes ?? 0;
        this.grupos = perfil.grupos ?? 0;

        this.publicacoes = perfil.publicacoes ?? 0;
        this.curtidasRecebidas = perfil.curtidasRecebidas ?? 0;

        this.carregando = false;
        this.changeDetectorRef.detectChanges();

      },

      error: erro => {

        console.error('Erro ao carregar perfil público:', erro);

        this.carregando = false;
        this.changeDetectorRef.detectChanges();

      }

    });

  }

  get inicial(): string {
    return (this.nome || 'U').charAt(0).toUpperCase();
  }

  get arroba(): string {
    return '@' + this.nome.toLowerCase().replace(/\s+/g, '');
  }

  // "Editor" para quem já publicou; "Leitor" para os demais
  get tipoBadge(): string {
    return this.publicacoes > 0 ? 'Editor' : 'Leitor';
  }

  get listaLinks(): string[] {
    return this.links
      .split('\n')
      .map(l => l.trim())
      .filter(l => l !== '');
  }

  editarPerfil(): void {
    this.router.navigate(['/meu-perfil']);
  }

}
