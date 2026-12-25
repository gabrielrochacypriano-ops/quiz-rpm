# QUIZ RPM — v2

Arena de aprendizado da RPM do Brasil: idiomas, perguntas (impostos, enquadramento fiscal, RPM, vendas, negociação, liderança), leituras de 2 minutos e ranking mensal com prêmios.

Tudo está em um arquivo só: `index.html`. Sem o Firebase configurado ele roda em **modo demonstração** (dados só no navegador).

## Ligar o login Google + ranking da empresa (Firebase)

1. Em https://console.firebase.google.com crie um projeto (ex.: `quiz-rpm`). Pode ser o mesmo esquema do EVO.
2. **Authentication → Sign-in method →** ative **Google**.
3. **Authentication → Settings → Authorized domains →** adicione `gabrielrochacypriano-ops.github.io` (o domínio onde o app fica).
4. **Firestore Database →** criar banco (modo produção) **→ Rules →** cole o conteúdo de `firestore.rules` e publique.
5. **Configurações do projeto → Seus apps → Web (</>)** → copie o `firebaseConfig`.
6. No `index.html`, troque `firebase: null,` por:
   ```js
   firebase: { apiKey: "...", authDomain: "...", projectId: "...", storageBucket: "...", messagingSenderId: "...", appId: "..." },
   ```
7. Hospedagem: GitHub Pages do repositório `gabrielrochacypriano-ops/quiz-rpm` (branch `main`, pasta raiz). Cada envio para o GitHub publica sozinho em https://gabrielrochacypriano-ops.github.io/quiz-rpm/ (leva 1 a 2 minutos).

A restrição de domínio está em três camadas: o Google já mostra só contas `@rpmdobrasil.com.br` (parâmetro `hd`), o app recusa qualquer outro e-mail, e as regras do Firestore bloqueiam quem não for do domínio.

## Como os dados ficam no Firestore
- `users/{uid}`: progresso completo da pessoa (campo `stateJson`, em texto). Só a própria pessoa lê e grava.
- `rank/{uid}`: só o placar (nome, foto, pontos da temporada, total, nota do teste da semana). Toda a empresa lê; é o que o ranking carrega.
- `aprovacoes/{uid__lingua__nivel}`: pedidos de avaliação dos idiomas.
- Ao mudar o `firestore.rules`, cole de novo no console (Firestore → Regras) e publique **antes** de enviar o `index.html` novo.

## Idiomas: fases, provas e aprovação do gestor
- Cada língua tem 20 fases: Iniciante, Intermediário, Avançado e Fluente, de 1 a 5.
- No fim de cada fase há uma prova (12 exercícios, mínimo de 80%), com listening sem texto, escrita e fala.
- Para entrar no Intermediário, no Avançado, no Fluente e para concluir o curso, a pessoa passa por uma avaliação ao vivo com o gestor. O pedido aparece no **Perfil** do gestor (card "Avaliações de idiomas"), onde ele marca a data e aprova ou não. Enquanto isso a pessoa treina.
- O teste de nivelamento vai até o Intermediário 5; resultado acima do Iniciante também entra na fila do gestor, que pode liberar a pessoa até o Avançado 1.
- Quem aprova: `CFG.admins` no `index.html` **e** a função `isAdmin()` no `firestore.rules` (as duas listas precisam ser iguais).
- Os pedidos ficam na coleção `aprovacoes` do Firestore.

## Correção das respostas escritas com IA (Claude Haiku)
Quando a resposta não bate com a esperada, o app pergunta ao Claude Haiku se ela também está certa (ex.: "Do you like dancing?" para "Você gosta de dançar?").
1. Crie uma chave em https://console.anthropic.com e instale o Firebase CLI.
2. Na pasta do projeto: `firebase functions:secrets:set ANTHROPIC_API_KEY` (cole a chave).
3. `firebase deploy --only functions` (precisa do plano Blaze; o custo do Haiku por correção é de frações de centavo).
4. Copie a URL da função `corrigir` para `iaUrl: '...'` no `CFG` do `index.html`.
Sem a URL, o app corrige só pela resposta esperada (com tolerância a acentos e pequenos erros).

## Ajustar pontos e prêmios
No topo do `<script>`, objeto `CFG`: teto diário, pontos por atividade, bônus, fim de semana sem pontos e a lista `prizes`.

## Limite conhecido
Os pontos são calculados no navegador. As regras do Firestore limitam cada gravação do ranking a +400 pts, mas uma pessoa com conhecimento técnico ainda conseguiria forçar pontos. Antes de valer prêmio de valor alto, o próximo passo é mover o cálculo para Cloud Functions.
