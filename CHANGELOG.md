# Changelog

Mudanças do Ficha Viva por versão. Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/); versões em [SemVer](https://semver.org/lang/pt-BR/). As notas para jogadores, em linguagem simples, ficam em `docs/NOTAS-DA-VERSAO.md`.

## [Não lançado]

## [1.1.11] — 2026-12-06

### Adicionado
- **Guia de Xanathar completo:** as 13 subclasses que faltavam, no mesmo padrão das 18 que já existiam (com o pacote XGE ligado): Caminho do Guardião Ancestral e do Arauto da Tempestade (Bárbaro), Domínio da Sepultura (Clérigo), Círculo do Pastor (Druida), Arqueiro Arcano e Cavaleiro (Guerreiro), Caminho do Mestre Bêbado e da Alma Solar (Monge), Juramento da Redenção (Paladino), Andarilho do Horizonte e Matador de Monstros (Patrulheiro), Magia das Sombras (Feiticeiro) e O Celestial (Bruxo).
  - Painel de botões na aba Combate para cada uma, com usos, CD e rolagem (Escudo Espiritual, Aura da Tempestade, Totem Espiritual, opções de Tiro Arcano, Manobra Protetora, Raio de Sol Radiante, Explosão Solar, Luz Curativa, Cão do Mau Agouro…). Recursos novos em `classResources.ts`.
  - Magias concedidas: Sepultura e Redenção (sempre preparadas), Andarilho e Matador (conhecidas, fora do limite), lista expandida do Celestial, os truques luz e chama sagrada do Celestial e escuridão da Magia das Sombras no 3º.
  - Canalizar Divindade: Caminho para a Sepultura; Emissário da Paz e Repreender o Violento. Emissário da Redenção no 20º. Conjuração Potente vale também para a Sepultura.
  - Escolhas na aba Evoluir: ambiente da Aura da Tempestade, opções de Tiro Arcano (2 no 3º, +1 em 7/10/15/18) e as perícias do Arqueiro Arcano e do Cavaleiro (chave `subclassSkill`).
  - Dano nas armas: Guerreiro Planar (+1d8/2d8 de energia no próximo acerto do turno) e Presa do Matador (+1d6, 1× por turno), com as marcas `planarWarrior` e `slayersPrey`.
  - Na ficha: resistência da Alma da Tempestade e da Alma Radiante, Atuação do Mestre Bêbado, visão no escuro de 36 m da Magia das Sombras e Silvestre do Pastor.
  - Importação do D&D Beyond reconhece os nomes em inglês das 13, e toda característica nova tem explicação.

## [1.1.10] — 2026-12-06

### Alterado
- **Tema Finn: vídeo novo e só no menu inicial.** Novo loop de 9,4 s, tirado do vídeo maior enviado pelo dono do personagem: trecho de 1 s até o fim, com fusão cruzada de 1,5 s no ponto em que o começo e o fim mais se parecem. O movimento segue a velocidade original, sem o "salto" a cada 5 s do loop anterior. 1280×720, 1,7 MB, sem som (`public/themes/finn/finn-loop.mp4`, pôster `finn-loop.webp`). O nome do arquivo mudou para o aparelho não reaproveitar o vídeo antigo do cache.
- A lista de heróis e a ficha voltam ao fundo da floresta parada. A chave **Fundo animado** (Configurações > Aparência) continua valendo para o menu inicial.

## [1.1.9] — 2026-12-06

### Adicionado
- **Vantagens guardadas** na aba Jogar (painel Recursos & Descanso): um contador livre para vantagens que o mestre dá e o jogador gasta depois. "+" guarda uma, "Usar" gasta uma (com Desfazer no aviso). A ficha só conta; como cada uma funciona é regra da mesa. Fica em `combat.storedAdvantages` (0 a 99) e não some nos descansos.
- **Configurações > Aparência > Fundo animado** (no tema Finn): liga ou desliga o vídeo. Começa desligado para quem pediu menos movimento ao sistema ou usa economia de dados, e a chave liga mesmo assim.

### Alterado
- **Tema Finn: o vídeo também toca na ficha**, com véu mais escuro, para o Finn aparecer nas margens e nos vãos sem atrapalhar a leitura. A versão de imprimir continua sem vídeo.

### Corrigido
- **Tema Finn, aba Jogar:** um losango e pedaços de cantoneira apareciam soltos no fim das colunas. Eram o enfeite do topo do painel que abria a coluna seguinte, que o navegador jogava para o pé da anterior. Agora cada painel leva o enfeite junto.
- O "+" do nível e o selo de regras voltam a rolar até o ponto certo da aba Evoluir com a troca de aba adiada.

## [1.1.8] — 2026-12-06

### Alterado
- **Modo leve automático para tablets modestos** (pensado no Galaxy Tab S6 Lite: 4 GB de RAM, GPU de entrada). Liga sozinho com `deviceMemory <= 4`, `hardwareConcurrency <= 4` ou economia de dados e fica em `<html data-perf="lite">` (`src/lib/devicePerf.ts`; para testar, `localStorage['fv-perf']` = `lite` ou `full`). O visual é o mesmo; saem os efeitos que redesenham a tela sem parar:
  - partículas do fundo a 30 quadros por segundo, na resolução CSS e com no máximo 24 pontos;
  - 4 runas flutuando em vez de 9;
  - sem a "respiração" do fundo e do cabeçalho, sem o vaivém das folhas do tema Finn;
  - sem desfoque por trás dos painéis (a barra do topo fica opaca ao rolar).
  - Medido com CPU 4× mais lenta: ficha parada de 36 para 60 quadros por segundo, rolagem de 34 ms para 17 ms por quadro.
- **Troca de aba da ficha:** a aba tocada acende na hora e o conteúdo vem logo atrás (`useDeferredValue`); as abas Retrato e Diário são baixadas em segundo plano com a ficha aberta.
- Tema Finn: a camada de folhas passa a cobrir só a tela (`position: fixed`), não a altura inteira da ficha.
- Imagens mais leves: emblema do dragão de 347 KB para 58 KB (640 px, tons de cinza) e pôster do vídeo do Finn de 110 KB para 67 KB.

## [1.1.7] — 2026-12-05

### Adicionado
- **Tema Elfo Sem Mana: Finn animado no fundo** do menu inicial e da lista de heróis. É um loop de 5 s sem emenda (fusão cruzada de 1 s entre o fim e o começo), 1280×720, sem som e com 810 KB (`public/themes/finn/finn-arco.mp4`, pôster `finn-arco.webp`).
  - Componente `FinnVideo`: só no tema Finn e só nessas duas telas (nas fichas, o fundo continua parado). Pausa com a aba escondida; com movimento reduzido ou economia de dados, fica a imagem parada.
  - Enquadramento próprio para tablet em pé e celular, para o brasão não cair no rosto do Finn, e véu mais forte na lista de heróis.
  - Não entra no precache do app.

### Alterado
- **Tema Elfo Sem Mana, polimento fino em todas as telas:**
  - aba Jogar: CA e os outros números viram placas fundas no couro; atributos viram pedras de metal com gema na cor de cada um; ação, bônus e reação viram tiras de couro costuradas, que ficam apagadas depois de usadas;
  - os selos de Inspiração e dos recipientes (Equipado, Mochila, Baú) perdem o reflexo arco-íris e viram placas de couro com filete de bronze e luz de esmeralda quando acesos;
  - nenhuma pílula redonda sobrando: modo de rolagem, salvamento, nível, perícias, chips de lembrete, botões do inventário, de ataque e dano, dados de vida, deslocamento, descanso, aba Dados e títulos do Retrato ganham o chanfro do diário;
  - Retrato: atributos, números e etiquetas no mesmo estilo da ficha;
  - cabeçalho da ficha só com as cantoneiras élficas, e o menu inicial sem a marca-d'água do dragão.

## [1.1.6] — 2026-12-05

### Corrigido
- **Dados 3D no dano com dados extras:** o arco com Ataque Furtivo (1d8 + 3d6), Marca do Caçador, Destruição Divina e outros extras caía na mesa como se todos fossem do dado da arma (4d8). Agora cada dado aparece no tipo certo (`RollResult.faces` e notação "1d8+3d6@…").
- A mesa dos dados 3D termina acima do painel do resultado, então nenhum dado para escondido atrás dele (no tablet, no crítico com 8 dados, todos ficam à vista).

## [1.1.5] — 2026-12-05

### Adicionado
- **Precisão Élfica** (talento racial do Xanathar) agora rola sozinha: com vantagem num ataque de DES, INT, SAB ou CAR, a ficha rola 3d20 e fica com o maior (o "rolar de novo um dos dados" do talento). Vale para ataques com arma de DES ou acuidade e para ataques de magia. FOR, desvantagem e dano não mudam. A rolagem aparece como "Precisão Élfica (3d20)" no histórico, e o dado físico pede os três d20.

## [1.1.4] — 2026-12-05

### Adicionado
- **Dead Eye, subclasse homebrew do Ladino** (adaptada pela mesa), com auditoria em `docs/auditoria/ladino.md`:
  - **Atirador Especializado:** proficiência com todas as armas à distância, alcance normal e máximo +⅓ (o arco longo vai a 60/240 m) e Procurar como ação bônus no painel.
  - **Mirar:** ação, usos iguais à proficiência (voltam no descanso longo). O Alvo Observado ocupa a concentração, como uma magia: começar encerra a anterior, e cai com a concentração, incapacitado ou no descanso.
  - Contra o Alvo Observado, a DES soma de novo no dano à distância (chip "Mirar" no dano da arma). Meia cobertura e rolar de novo um 1 ficam como lembrete.
  - Aparece para escolher sempre, marcada como homebrew; só o 3º nível tem características por enquanto.

## [1.1.3] — 2026-12-05

### Adicionado
- **Tema Elfo Sem Mana** (só escuro), feito para Finn, o elfo ladino que não usa mana:
  - floresta sob a lua de cobre com um véu escuro e uma moldura de névoa verde no fundo;
  - painéis de couro, pedras de atributo em metal escurecido e anotações em papel envelhecido;
  - cantoneiras élficas, divisor com gema verde e brasão próprio (duas flechas cruzadas e uma adaga);
  - ícones próprios nas abas da ficha e na navegação do celular, e moldura de bronze no retrato;
  - Cormorant SC e Cinzel nos títulos, Alegreya Sans no texto, Crimson Pro no diário;
  - PDF em pergaminho claro e dado na cor da gema do arco.
  - no tablet de toque (como o Galaxy Tab S6 Lite): botões com pelo menos 44 px, nenhum texto abaixo de 11,5 px, menu inicial sem cortar o brasão quando deitado.
- O componente `Icon` passa a marcar `data-icon` no SVG, para um tema poder trocar o desenho de um ícone pelo CSS.

### Corrigido
- Configurações → Aparência: a descrição do tema não deixa mais nomes próprios em minúscula.

## [1.1.2] — 2026-12-04

### Adicionado
- **As subclasses leves do Xanathar e do Tasha**, com auditoria em `docs/auditoria/`:
  - **Guerreiro, Samurai:** Espírito de Luta com PV temporários, Cortesão Elegante (SAB na Persuasão e salvaguarda), Espírito Incansável na iniciativa e Força Antes da Morte.
  - **Ladino, Inquisitivo:** Intuição nunca abaixo de 8, Luta Perspicaz, Olhar Firme, Olho Infalível e +3d6 no Furtivo (Olho para Fraquezas).
  - **Ladino, Mentor:** ferramentas e idiomas, Ajudar como ação bônus e Desvio.
  - **Ladino, Batedor:** Natureza e Sobrevivência dobradas, +3 m, vantagem na iniciativa e Escaramuçador.
  - **Feiticeiro, Feitiçaria da Tempestade:** Primordial, resistência e depois imunidade a elétrico e trovejante, Magia Tempestuosa, Fúria da Tempestade e Alma do Vento.
  - **Mago, Magia de Guerra:** INT na iniciativa, Deflexão Arcana, Surto de Poder com a regra de descanso e Magia Durável (+2 de CA e salvaguardas concentrando).
  - **Paladino, Juramento dos Vigilantes:** magias, Canalizar, Aura da Sentinela na iniciativa, Repreensão Vigilante e Baluarte Mortal.
  - Todas no painel de subclasse da aba Combate e nos pacotes Xanathar e Tasha.

## [1.1.1] — 2026-12-04

### Adicionado
- **A subclasse mais jogada de cada classe, do Xanathar e do Tasha** (pelos dados do D&D Beyond), com auditoria do 1 ao 20 em `docs/auditoria/`:
  - **Bárbaro, Caminho do Fanático:** Fúria Divina no dano da arma e Presença Zelosa.
  - **Clérigo, Domínio da Forja:** magias de domínio, Bênção da Forja, Bênção do Artesão, Golpe Divino de fogo, +1 de CA e resistência a fogo.
  - **Druida, Círculo dos Sonhos:** Bálsamo da Corte de Verão com reserva de d6, Caminhos Ocultos e Andarilho dos Sonhos.
  - **Guerreiro, Cavaleiro Rúnico:** runas como escolhas e recursos, Poder do Gigante (vantagem em FOR e dano extra), Runa do Fogo no dano, Escudo Rúnico.
  - **Monge, Caminho do Kensei:** armas kensei viram armas de monge, Aparar Ágil, Tiro do Kensei, Golpe Hábil e Afiar a Lâmina.
  - **Paladino, Juramento de Conquista:** magias, Canalizar (Presença Conquistadora e Ataque Guiado) e Conquistador Invencível.
  - **Patrulheiro, Perseguidor Sombrio:** +SAB na iniciativa, Emboscada Temível no dano, Visão Umbral, magias conhecidas e Mente de Ferro.
  - **Ladino, Espadachim:** +CAR na iniciativa, Panache, Manobra Elegante e Mestre Duelista.
  - **Feiticeiro, Alma Divina:** lista do clérigo nas magias que pode aprender, magia de afinidade, Favorecido pelos Deuses e Recuperação Sobrenatural.
  - **Bruxo, A Lâmina Maldita:** ataca com CAR, Maldição da Lâmina (dano e crítico 19–20), Espectro Amaldiçoado e Armadura de Maldições.
  - **Mago, Cantor da Lâmina:** Canção da Lâmina (+INT na CA, +3 m, vantagem em Acrobacia), Ataque Extra e Canção da Vitória.
  - **Painel novo na aba Combate** para essas subclasses, com usos, CD e rolagens.
  - Todas seguem os pacotes Xanathar e Tasha em Configurações.
- **Bardo com os 8 colégios de 2014:** além de Conhecimento e Bravura, Glamour, Espadas e Sussurros (Xanathar), Criação e Eloquência (Tasha) e Espíritos (Van Richten).
  - **No dano da arma:** Floreio de Lâmina (Espadas, com Floreio do Mestre) e Lâminas Psíquicas (Sussurros) gastam a Inspiração e somam sozinhos.
  - **No painel do Bardo:** Manto de Inspiração, Majestade, Palavras de Terror, Atuação da Criação e Animadora, Palavras Perturbadoras, Contos do Além e os demais, com CD e usos por descanso.
  - **Automático:** Língua de Prata (d20 mínimo 10), orientação dos Espíritos, armadura média e cimitarra das Espadas, Ataque Extra no 6º.
  - **Pacotes de conteúdo:** os colégios novos seguem os pacotes Xanathar e Tasha, e o Colégio dos Espíritos ganhou o pacote novo Van Richten. Com o pacote desligado, o colégio não aparece para escolher, mas a ficha que já o tem continua funcionando.
  - **Auditoria:** `docs/auditoria/bardo.md`.

### Mudado
- **Temas em teste:** o app oferece 4 temas, Véu Astral, Corte Carmesim, Eclipse e Guilda Rubra.
  - **Escondidos:** Noite Arcana, Forja Dourada, Bosque Élfico e Ouro Velho continuam no código, mas não aparecem no seletor, no alternador nem na impressão. O CSS deles não é baixado.
  - **Quem estava num deles:** abre no Véu Astral, sem perder nada.
  - **Para trazer um de volta:** ponha o id em `THEME_ORDER` (`src/data/themes.ts`) e em `VISIVEIS` (`index.html`). Um teste confere que as duas listas batem.

### Removido
- **Vídeos de fundo:** o menu, a tela Entrar, o retorno do login, a Forja e as raças/classes não tocam mais vídeo. Saíram 8 vídeos, cerca de 12,5 MB que iam junto em todo deploy.
  - `public/assets/bg.mp4`
  - `public/assets/bruxo-bg.mp4`
  - `public/assets/irmas/`, os vídeos e as capas
  - `src/assets/racas/`, os vídeos e as capas do antigo Palco das origens
- **Código e configuração ligados aos vídeos:**
  - o player de vídeo do fundo;
  - a opção "Vídeos de fundo" em Configurações e a preferência `bgVideo`;
  - o campo `video` de raças e classes;
  - o CSS do menu "ao lado do vídeo".
- **O que continua:** o fundo de cada tema, com gradiente, runas, partículas e estrelas.

## [1.1.0] — 2026-11-24

Rodada profissional: segurança, caça a bugs, design system, desempenho e acessibilidade (`docs/PLANO-PROFISSIONAL.md`). Nenhuma mudança quebra fichas salvas: as antigas são migradas sozinhas na leitura.

### Adicionado
- **Rede de segurança no CI:**
  - ESLint (TypeScript, hooks, acessibilidade) com 0 avisos.
  - Orçamento de tamanho do pacote (`npm run budget`): entrada < 300 KB.
  - Teste de fumaça das 16 páginas.
  - Guarda contra estilo solto e cor fixa (`npm run debt`): por arquivo, só podem diminuir.
- **Design system:**
  - Tokens de cor, espaço, texto, cantos, movimento e camadas (`src/styles/tokens.css`, `docs/DESIGN-TOKENS.md`).
  - Primitivos: Button, IconButton, Field, Segmented, Chip, Badge e Tabs.
  - Camadas: Modal, Sheet, Popover, Tooltip e Toast.
  - Catálogo `/dev/ui`, só em desenvolvimento.
- **Medições e ferramentas:**
  - `npm run vitals`: LCP, FCP e CLS das telas principais num celular médio (`docs/DESEMPENHO.md`).
  - `npm run art`: gera a arte de magias e itens no tamanho do app, a partir dos originais em `arte-original/`.
- **Testes de ponta a ponta novos:**
  - foco visível no Tab nos 8 temas;
  - leitor de tela;
  - tamanhos de tela (320 px nos 8 temas e alvos de toque ≥ 24 px);
  - janelas que prendem o foco.
- **Versão no menu:** mostra a versão de lançamento (esta, 1.1.0), além da data do build e do commit.

### Mudado
- **Pacote de entrada:** 730 → 248 KB.
  - As regras do jogo (combate, magias, inventário, criação, importação) e os ícones completos carregam sob demanda, e são pré-carregados enquanto a pessoa está na tela inicial.
  - JS inicial: 1.116 → 633 KB. Comprimido: 401 → 243 KB.
- **Imagens:** as cartas de magia e de item vão no tamanho que aparecem (560×700).
  - Magias: 195 → 35 MB.
  - Itens: 30,5 → 12,5 MB.
- **Tela inicial no celular:** LCP de 2,76 → 2,22 s.
  - O tema e a fonte do título baixam junto com o JS.
  - A primeira tela não começa mais invisível.
- **Estilos:**
  - As telas trocaram `style={{…}}` por CSS com tokens: 857 → 322.
  - `globals.css`: 9.011 → 1.181 linhas, dividido em 7 arquivos; 39 classes sem uso saíram.
  - Prints antes e depois idênticos.
- **Leitor de tela:**
  - Toda tela tem `main`. A ficha tem `h1` (nome do herói) e seções em `h2`/`h3`.
  - Botões curtos ganharam nome completo ("Sofrer 5 de dano", "Teste de Força -1", "+1 ACERTO com Bordão").
  - O PV é anunciado quando muda, e as dicas descrevem o botão que embrulham.
- **Teclado:**
  - Toda parada do Tab mostra o foco, nos 8 temas.
  - A gaveta "Mais" da ficha no celular anda nas setas e devolve o foco.
  - As dicas não são mais uma parada extra: a aba Jogar foi de 120 para 108 paradas.
- **Toque:** peças menores que 24 px ganham área invisível no celular, sem mudar o desenho.

### Corrigido
- **B-001:** a ficha do Patrulheiro cobrava o idioma do inimigo favorito.
- **B-003:** memorizações das abas Magias e Retrato ignoravam parte da ficha.
- **B-004:** as opções de Especialização do Ladino estavam sem nome de grupo.
- **B-005:** sem internet, um pedaço do app que não tinha baixado fazia a página sumir.
- **B-006:** contraste de 2,96:1 no Corte Carmesim escuro.
- **B-007:** no mapa, Esc e depois F não voltava para a tela cheia.
- **B-008:** janelas feitas à mão não prendiam o foco nem fechavam com Esc.
- **B-009:** temas que reconheciam peças pelo estilo inline deixaram de achá-las.
- **B-010:** o "Salvar" do Discord da mesa ficava espremido.
- **B-012:** duas artes de item vazias apareciam quebradas.
- **Dependências:** `npm audit fix` (react-router).

### Conhecido
- **B-013:** na primeira visita em 4G lenta, a ficha e Seus heróis levam ~6 s; com o app já aberto antes, 1,0–1,4 s.
- **B-011:** o formato do card do herói definido por 4 temas nunca valeu (decisão de design pendente).
- **B-002:** alertas de segurança só nas ferramentas de desenvolvimento (vitest/vite).

## [1.0.0]

Versão de partida: o que o app já tinha antes da rodada profissional.
- ficha de D&D 5e (2014);
- criação guiada;
- mesa ao vivo com o mestre;
- sincronização na nuvem e uso offline;
- 8 temas.
