import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { SessaoService } from '../../services/sessao.service';

type Aba = 'titulos' | 'recentes' | 'conversa' | 'membros';

@Component({
  selector: 'app-grupo-detalhe',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './grupo-detalhe.html',
  styleUrl: './grupo-detalhe.css'
})
export class GrupoDetalhe implements OnInit, OnDestroy {

  id = 0;

  grupo: any = null;

  carregando = true;

  naoEncontrado = false;

  abaAtiva: Aba = 'titulos';

  processando = false;

  // conversa
  mensagens: any[] = [];

  novaMensagem = '';

  enviandoMensagem = false;

  private timerConversa: any = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService,
    private changeDetectorRef: ChangeDetectorRef
  ) {}

  ngOnInit(): void {

    this.id = Number(this.route.snapshot.paramMap.get('id'));

    if (!this.id) {
      this.naoEncontrado = true;
      this.carregando = false;
      return;
    }

    this.carregar();

  }

  ngOnDestroy(): void {
    this.pararConversa();
  }

  carregar(): void {

    const usuario = SessaoService.usuario();

    this.apiService.obterGrupo(this.id, usuario ? usuario.id : 0).subscribe({

      next: grupo => {
        this.grupo = grupo;
        this.carregando = false;
        this.changeDetectorRef.detectChanges();
      },

      error: erro => {
        console.error('Erro ao carregar grupo:', erro);
        this.naoEncontrado = true;
        this.carregando = false;
        this.changeDetectorRef.detectChanges();
      }

    });

  }

  get inicial(): string {
    return (this.grupo?.nome || '?').charAt(0).toUpperCase();
  }

  get textoMembros(): string {
    const total = this.grupo?.membros?.length ?? 0;
    return total + (total === 1 ? ' membro' : ' membros');
  }

  get textoTitulos(): string {
    const total = this.grupo?.titulos ?? 0;
    return total + (total === 1 ? ' título' : ' títulos');
  }

  mudarAba(aba: Aba): void {

    this.abaAtiva = aba;

    if (aba === 'conversa') {
      this.iniciarConversa();
    } else {
      this.pararConversa();
    }

  }

  // ===== seguir / deixar de seguir =====

  alternarSeguir(): void {

    const usuario = SessaoService.usuario();

    if (!usuario || this.processando) {
      return;
    }

    this.processando = true;

    const chamada = this.grupo.seguindo
      ? this.apiService.deixarGrupo(this.id, usuario.id)
      : this.apiService.seguirGrupo(this.id, usuario.id);

    chamada.subscribe({

      next: () => {
        this.processando = false;
        this.carregar();
      },

      error: erro => {
        console.error('Erro ao seguir/deixar de seguir:', erro);
        this.processando = false;
        alert('Não foi possível concluir a ação.');
      }

    });

  }

  // ===== conversa =====

  iniciarConversa(): void {

    this.pararConversa();
    this.carregarMensagens();

    this.timerConversa = setInterval(() => this.carregarMensagens(), 5000);

  }

  pararConversa(): void {

    if (this.timerConversa) {
      clearInterval(this.timerConversa);
      this.timerConversa = null;
    }

  }

  carregarMensagens(): void {

    this.apiService.listarMensagensGrupo(this.id).subscribe({

      next: itens => {
        this.mensagens = itens;
        this.changeDetectorRef.detectChanges();
      },

      error: erro => console.error('Erro ao carregar mensagens:', erro)

    });

  }

  enviarMensagem(): void {

    const texto = this.novaMensagem.trim();

    if (!texto || this.enviandoMensagem) {
      return;
    }

    this.enviandoMensagem = true;

    this.apiService.enviarMensagemGrupo(this.id, texto).subscribe({

      next: () => {
        this.novaMensagem = '';
        this.enviandoMensagem = false;
        this.carregarMensagens();
      },

      error: erro => {
        console.error('Erro ao enviar mensagem:', erro);
        this.enviandoMensagem = false;

        let motivo = 'Não foi possível enviar a mensagem.';

        if (erro.status === 401) {
          motivo = 'Sessão expirada. Saia e entre novamente no sistema.';
        } else if (erro.status === 403) {
          motivo = 'Siga o grupo para participar da conversa.';
        } else if (erro.status === 404) {
          motivo = 'A rota de mensagens não foi encontrada na API. Confira se o GrupoMensagemController está com o conteúdo completo.';
        } else if (erro.status === 0) {
          motivo = 'Não foi possível conectar à API. Confira se ela está rodando.';
        } else if (erro.status) {
          motivo = 'Erro ' + erro.status + ' ao enviar a mensagem.';
        }

        alert(motivo);
      }

    });

  }

  minhaMensagem(m: any): boolean {
    const usuario = SessaoService.usuario();
    return !!usuario && m.idUsuario === usuario.id;
  }

  horaMensagem(data: string): string {
    return new Date(data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  voltar(): void {
    this.router.navigate(['/grupos-seguidos']);
  }

}
