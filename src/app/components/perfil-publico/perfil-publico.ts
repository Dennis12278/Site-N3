import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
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

  // id do perfil exibido (o da rota /perfil/:id, ou o do próprio usuário)
  idPerfil = 0;

  privado = false;
  naoEncontrado = false;

  // seguir
  segue = false;
  salvandoSeguir = false;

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
    private route: ActivatedRoute,
    private apiService: ApiService,
    private router: Router,
    private changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    // o componente é reaproveitado ao ir de /perfil/1 para /perfil/2
    this.route.paramMap.subscribe(params => {

      const idRota = Number(params.get('id'));

      this.idPerfil = idRota || SessaoService.idUsuario();

      this.carregar();

    });

  }

  get ehMeuPerfil(): boolean {
    return this.idPerfil === SessaoService.idUsuario();
  }

  carregar(): void {

    if (!this.idPerfil) {
      return;
    }

    this.carregando = true;
    this.naoEncontrado = false;
    this.segue = false;

    this.apiService.obterPerfilPublico(this.idPerfil).subscribe({

      next: perfil => {

        this.nome = perfil.nome;
        this.biografia = perfil.biografia ?? '';
        this.links = perfil.links ?? '';
        this.avatarUrl = perfil.avatar ?? null;
        this.privado = !!perfil.privado;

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

        this.carregarSegue();

      },

      error: erro => {

        console.error('Erro ao carregar perfil público:', erro);

        this.naoEncontrado = erro.status === 404;
        this.carregando = false;
        this.changeDetectorRef.detectChanges();

      }

    });

  }

  private carregarSegue(): void {

    if (this.ehMeuPerfil) {
      return;
    }

    this.apiService.segueUsuario(this.idPerfil).subscribe({

      next: resposta => {
        this.segue = resposta.segue;
        this.changeDetectorRef.detectChanges();
      },

      error: erro => console.error('Erro ao verificar se segue:', erro)

    });

  }

  alternarSeguir(): void {

    const sessao = SessaoService.usuario();

    if (!sessao || this.ehMeuPerfil || this.salvandoSeguir) {
      return;
    }

    this.salvandoSeguir = true;

    const chamada = this.segue
      ? this.apiService.deixarDeSeguirUsuario(sessao.id, this.idPerfil)
      : this.apiService.seguirUsuario(sessao.id, this.idPerfil);

    chamada.subscribe({

      next: () => {

        this.segue = !this.segue;

        // atualiza o contador de seguidores na hora
        this.seguidores += this.segue ? 1 : -1;

        this.salvandoSeguir = false;
        this.changeDetectorRef.detectChanges();

      },

      error: erro => {

        console.error('Erro ao alterar seguir:', erro);

        this.salvandoSeguir = false;

        alert('Não foi possível atualizar. Tente novamente.');

        this.changeDetectorRef.detectChanges();

      }

    });

  }

  buscarUsuarios(): void {
    this.router.navigate(['/buscar-usuarios']);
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
