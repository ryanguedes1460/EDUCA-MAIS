# Comunidade: amigos, salas de estudo, chat e videochamada

Endereço no app: `#comunidade` (menu **Comunidade > Salas e amigos**). Precisa de conta e internet.

## O que o aluno faz
- **Amigos**: cada conta ganha um nome de usuário (`@ana.souza4821`), que pode ser trocado em *Amigos > Editar*. A busca acha pelo nome ou pelo @. O e-mail nunca aparece. Pedido de amizade, aceitar, recusar, desfazer e **bloquear** (quem bloqueia some da busca da outra pessoa e não recebe mais pedidos nem mensagens diretas). Dá para **não aparecer na busca**: aí só amigos encontram a conta.
- **Online agora**: o app avisa o servidor enquanto está aberto; quem apareceu nos últimos 5 minutos fica com a bolinha verde.
- **Salas de estudo**: públicas (qualquer um acha e entra), só amigos (os amigos de quem criou acham e entram) ou fechadas (só com o código de 8 letras). Nome, matéria, descrição e limite de 2 a 50 pessoas. Quem criou edita, remove participantes, apaga mensagens e encerra a sala. Se quem criou sair, a sala passa para quem está há mais tempo.
- **Conversa direta** entre amigos (botão *Conversar*).
- **Chat**: o app busca as mensagens novas a cada 3 a 20 segundos (mais devagar quando a conversa está parada, para caber no plano grátis), com "aqui agora", mensagens não lidas, apagar a própria mensagem e **denunciar**.
- **Videochamada e mostrar a tela** dentro de qualquer sala ou conversa (LiveKit). Microfone, câmera e "Mostrar minha tela" (no computador; o celular não permite compartilhar a tela pelo navegador). Quem está na chamada aparece para os outros da sala com o botão *Entrar*.

## Administração
- *Comunidade > Denúncias* (só aparece para a administração): mensagem denunciada, quem denunciou, sala, e "Marcar como resolvida". Para suspender alguém, use o bloqueio de conta no painel.
- No painel de cada aluno, a parte **Comunidade** pode ser desligada (como as outras partes). O servidor também confere: sem a parte, nenhuma função da Comunidade responde.

## Menores de idade
- A Comunidade começa **desligada** para quem informou ter menos de 18 anos e para as contas que vieram do servidor antigo, que não informaram a idade. A administração liga em *Alunos e liberação*, de preferência depois de falar com o responsável.
- Quem informou ter 18 anos ou mais começa com ela ligada.

## Segurança (tudo conferido no servidor)
- Código em `servidor/comunidade.js`. As tabelas (`social_profiles`, `friendships`, `user_blocks`, `study_rooms`, `room_members`, `room_messages`, `social_reports`) não aparecem em `servidor/tabelas.js`: só as funções chegam a elas.
- Cada um vê só as próprias amizades; mensagens e participantes só para quem está na sala; denúncias só para a administração. Ninguém edita mensagens.
- Limites de uso: 20 mensagens por minuto e 400 por hora, 40 pedidos de amizade por hora, 120 buscas por hora, 10 salas novas por dia, 20 denúncias por dia.

## Ativar a videochamada (uma vez)
O chat funciona sem isso, e o botão *Videochamada* só aparece depois destes passos.
1. Crie uma conta grátis em https://cloud.livekit.io e um projeto chamado "Educa Mais". Confira os limites do plano grátis em https://livekit.com/pricing.
2. Em **Settings > Keys**, crie uma chave e copie a **URL** (`wss://....livekit.cloud`), a **API Key** e a **API Secret**.
3. No Educa Mais, cole os três valores em **Administração > Vendas e assinaturas > Contato e videochamada**. O servidor confere a chave com o LiveKit antes de guardar e nunca mais mostra o segredo.

Só quem participa da sala recebe a entrada da chamada, com o nome da conta. A biblioteca de vídeo (`vendor-extra/livekit-client.umd.js`, LiveKit 2.26.3, licença Apache 2.0) só é baixada quando alguém entra numa chamada.
