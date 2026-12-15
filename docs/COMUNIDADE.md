# Comunidade: amigos, salas de estudo, chat e videochamada

Endereço no app: `#comunidade` (menu **Comunidade > Salas e amigos**). Precisa de conta e internet.

## O que o aluno faz
- **Amigos**: cada conta ganha um nome de usuário (`@ana.souza4821`), que pode ser trocado em *Amigos > Editar*. A busca acha pelo nome ou pelo @. O e-mail nunca aparece. Pedido de amizade, aceitar, recusar, desfazer e **bloquear** (quem bloqueia some da busca da outra pessoa e não recebe mais pedidos nem mensagens diretas). Dá para **não aparecer na busca**: aí só amigos encontram a conta.
- **Online agora**: o app avisa o servidor a cada minuto enquanto está aberto; quem apareceu nos últimos 3 minutos fica com a bolinha verde.
- **Salas de estudo**: públicas (qualquer um acha e entra), só amigos (os amigos de quem criou acham e entram) ou fechadas (só com o código de 8 letras). Nome, matéria, descrição e limite de 2 a 50 pessoas. Quem criou edita, remove participantes, apaga mensagens e encerra a sala. Se quem criou sair, a sala passa para quem está há mais tempo.
- **Conversa direta** entre amigos (botão *Conversar*).
- **Chat em tempo real** (Supabase Realtime), com "aqui agora", mensagens não lidas, apagar a própria mensagem e **denunciar**.
- **Videochamada e mostrar a tela** dentro de qualquer sala ou conversa (LiveKit). Microfone, câmera e "Mostrar minha tela" (no computador; o celular não permite compartilhar a tela pelo navegador). Quem está na chamada aparece para os outros da sala com o botão *Entrar*.

## Administração
- *Comunidade > Denúncias* (só aparece para a administração): mensagem denunciada, quem denunciou, sala, e "Marcar como resolvida". Para suspender alguém, use o bloqueio de conta no painel.
- No painel de cada aluno, a parte **Comunidade** pode ser desligada (como as outras partes). O servidor também confere: sem a parte, nenhuma função da Comunidade responde.

## Segurança (tudo conferido no servidor)
- Tabelas: `social_profiles`, `friendships`, `user_blocks`, `study_rooms`, `room_members`, `room_messages`, `social_reports` (migração `20261215001600_comunidade.sql`).
- Leitura com RLS: cada um vê só as próprias amizades; mensagens e participantes só para quem está na sala; denúncias só para a administração.
- Escrita só por funções (`friend_request`, `room_join`, `direct_open`…), exceto enviar mensagem, que a RLS só aceita de quem participa da sala, com conta ativa e a parte liberada. Ninguém edita mensagens direto na tabela.
- Limites de uso: 20 mensagens por minuto e 400 por hora, 40 pedidos de amizade por hora, 120 buscas por hora, 10 salas novas por dia, 20 denúncias por dia.

## Ativar a videochamada (uma vez, uns 10 minutos)
O chat funciona sem isso. A videochamada precisa de uma conta grátis no LiveKit Cloud (5.000 minutos por mês grátis; depois, plano Ship de US$ 50/mês com 150 mil minutos).
1. Crie a conta em https://cloud.livekit.io e um projeto chamado "Educa Mais".
2. Em **Settings > Keys**, crie uma chave. Anote a **URL** (`wss://....livekit.cloud`), a **API Key** e a **API Secret**.
3. No Supabase do Educa Mais, publique a função: `npx supabase functions deploy sala-video --project-ref aisordjzjqxomwoenymj` (ou peça ao Claude).
4. Em **Supabase > Edge Functions > Secrets**, crie `LIVEKIT_URL`, `LIVEKIT_API_KEY` e `LIVEKIT_API_SECRET` com os valores do passo 2. A API Secret nunca vai para o site.
5. Pronto: o botão *Videochamada* passa a funcionar em todas as salas.

A função `supabase/functions/sala-video` só entrega a "chave de entrada" da chamada para quem participa da sala, com o nome da conta. Cada sala tem a sua própria chamada.
A biblioteca de vídeo (`vendor-extra/livekit-client.umd.js`, LiveKit 2.26.3, licença Apache 2.0) só é baixada quando alguém entra numa chamada.
