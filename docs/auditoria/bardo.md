# Auditoria — Bardo (5e 2014), nível 1 ao 20, com os 8 colégios

Colégios: Conhecimento e Bravura (Livro do Jogador); Glamour, Espadas e Sussurros (Guia de Xanathar); Criação e Eloquência (Caldeirão de Tasha); Espíritos (Van Richten). Os seis de fora do PHB não são SRD: `source` em `src/data/subclasses.ts` marca o livro, e eles só aparecem para escolher com o pacote ligado em Configurações → Pacotes de conteúdo (Xanathar, Tasha ou Van Richten). Uma ficha que já tem o colégio continua funcionando com o pacote desligado.

Legenda: ✅ automático · 🎲 rola/conta · 📋 texto (narrativo) · 🔧 corrigido nesta auditoria (antes era só aparente).

| Nível | Característica | Estado | Onde |
|---|---|---|---|
| 1 | Conjuração (CAR, magias conhecidas, rituais), 3 instrumentos | ✅ | Aba Magias e Escolhas |
| 1 | Inspiração de Bardo (CAR usos; d6 → d8 → d10 → d12) | ✅ | Recurso |
| 1 | Dar Inspiração (ação bônus, 18 m) | 🔧 🎲 | Painel "Bardo": gasta o dado e a ação bônus |
| 2 | Pau pra Toda Obra (meia proficiência sem treino, inclusive iniciativa) | ✅ | Perícias e iniciativa |
| 2 | Canção de Descanso (d6 → d8 → d10 → d12) | 🔧 🎲 | Painel: rola o dado, com "Em mim" |
| 3 | Aptidão (2 perícias; +2 no 10º) | ✅ | Ficha → Perícias |
| 5 | Fonte de Inspiração (volta no descanso curto) | ✅ | Recurso |
| 6 | Contraencanto (ação) | 🔧 🎲 | Painel |
| 10/14/18 | Segredos Mágicos | ✅ | Escolhas |
| 20 | Inspiração Superior (volta 1 ao rolar iniciativa) | ✅ | Rolar Iniciativa |

## Colégio do Conhecimento (PHB)
| Nível | Característica | Estado | Onde |
|---|---|---|---|
| 3 | Proficiências Adicionais (3 perícias) | ✅ | Escolhas |
| 3 | Palavras Cortantes (reação, subtrai o dado) | 🔧 🎲 | Painel: rola e gasta o dado e a reação |
| 6 | Segredos Mágicos Adicionais (2, fora do limite) | ✅ | Escolhas |
| 14 | Habilidade Incomparável (dado no seu teste) | 🔧 🎲 | Painel: soma ao último teste rolado |

## Colégio da Bravura (PHB)
| Nível | Característica | Estado | Onde |
|---|---|---|---|
| 3 | Proficiências marciais (média, escudos, armas marciais) | ✅ | Proficiências |
| 3 | Inspiração de Combate (dado no dano ou na CA) | 🔧 📋 | Texto do Dar Inspiração |
| 6 | Ataque Extra | ✅ | Ação Atacar: 2 ataques |
| 14 | Magia de Batalha | 📋 | Lembrete |

## Colégio do Glamour (Xanathar)
| Nível | Característica | Estado | Onde |
|---|---|---|---|
| 3 | Manto de Inspiração (ação bônus, Inspiração; 5/8/11/14 PV temp. para até CAR alvos; reação para andar) | 🔧 🎲 | Painel: gasta o dado e a ação bônus, com "Em mim" |
| 3 | Atuação Fascinante (CAR humanoides, SAB ou enfeitiçado 1 h; descanso curto) | 🔧 🎲 | Recurso + painel, com a CD |
| 6 | Manto de Majestade (comando sem espaço, concentração 1 min; descanso longo) | 🔧 🎲 | Recurso + painel: gasta a ação bônus e liga a concentração |
| 14 | Majestade Inquebrável (CAR para atacar você; descanso curto) | 🔧 🎲 | Recurso + painel |

## Colégio das Espadas (Xanathar)
| Nível | Característica | Estado | Onde |
|---|---|---|---|
| 3 | Proficiências de Lâmina (armadura média, cimitarra; arma como foco) | ✅ | Proficiências |
| 3 | Estilo de Luta (Duelo ou Duas Armas) | ✅ | Escolhas; o dano já soma |
| 3 | Floreio de Lâmina (+3 m na ação Atacar; Defensivo, Cortante ou Móvel; 1×/turno) | 🔧 ✅ | Dano da arma: rola o dado, soma ao dano (não dobra no crítico), gasta a Inspiração e diz o efeito |
| 6 | Ataque Extra | ✅ | Ação Atacar: 2 ataques |
| 14 | Floreio do Mestre (d6 sem gastar Inspiração) | 🔧 ✅ | Dano da arma: opção "rolar 1d6" |

## Colégio dos Sussurros (Xanathar)
| Nível | Característica | Estado | Onde |
|---|---|---|---|
| 3 | Lâminas Psíquicas (2d6 → 3d6 → 5d6 → 8d6 psíquico, Inspiração, 1×/turno) | 🔧 ✅ | Dano da arma: soma os dados (dobram no crítico) e gasta a Inspiração |
| 3 | Palavras de Terror (SAB ou amedrontado 1 h; descanso curto) | 🔧 🎲 | Recurso + painel |
| 6 | Manto de Sussurros (reação; aparência por 1 h, Enganação +5; descanso curto) | 🔧 🎲 | Recurso + painel: gasta a reação |
| 14 | Saber das Sombras (SAB ou enfeitiçado 8 h; descanso longo) | 🔧 🎲 | Recurso + painel: gasta a ação |

## Colégio da Criação (Tasha)
| Nível | Característica | Estado | Onde |
|---|---|---|---|
| 3 | Partícula de Potencial (teste, ataque ou salvaguarda) | 🔧 📋 | Texto do Dar Inspiração, com a CD e o dado |
| 3 | Atuação da Criação (20 po × nível; Médio → Grande 6º → Enorme 14º; horas = proficiência) | 🔧 🎲 | Recurso + painel; sem uso, gasta espaço de 2º+ |
| 6 | Atuação Animadora (Item Dançante: CA 16, PV 10 + 5 × nível, golpe 1d10 + prof) | 🔧 🎲 | Recurso + painel com a ficha do item; sem uso, gasta espaço de 3º+ |
| 14 | Crescendo Criativo (CAR objetos, mín. 2) | 🔧 ✅ | Painel: a Atuação da Criação já conta os objetos |

## Colégio da Eloquência (Tasha)
| Nível | Característica | Estado | Onde |
|---|---|---|---|
| 3 | Língua de Prata (d20 mínimo 10 em Persuasão e Enganação) | 🔧 ✅ | Rolagem da perícia, como o Talento Confiável |
| 3 | Palavras Perturbadoras (ação bônus, −dado na próxima salvaguarda) | 🔧 🎲 | Painel: rola e gasta o dado e a ação bônus |
| 6 | Inspiração Infalível | 🔧 📋 | Texto do Dar Inspiração |
| 6 | Fala Universal (CAR criaturas, 1 h; descanso longo ou qualquer espaço) | 🔧 🎲 | Recurso + painel |
| 14 | Inspiração Contagiante (reação, CAR vezes por descanso longo) | 🔧 🎲 | Recurso + painel: gasta a reação |

## Colégio dos Espíritos (Van Richten)
| Nível | Característica | Estado | Onde |
|---|---|---|---|
| 3 | Sussurros Orientadores (orientação, 18 m) | ✅ | Aba Magias (concedida) |
| 3 | Foco Espiritual (vela, bola de cristal, crânio, cordas, varinha) | 📋 | Lembrete no painel |
| 3 | Contos do Além (ação bônus + Inspiração; tabela 1–12 pelo dado; guarda 1 conto; conta com uma ação) | 🔧 🎲 | Painel: rola, guarda o conto, rola dano/cura/PV temp. com a CD; some no descanso |
| 6 | Foco Espiritual (+1d6 no dano ou cura de magia de bardo) | 🔧 🎲 | Painel: rola o d6 |
| 6 | Sessão Espiritual (ritual; descanso longo) | 🔧 📋 | Recurso + painel |
| 14 | Conexão Mística (rola 2× e escolhe; iguais = qualquer conto) | 🔧 ✅ | Painel: mostra as duas opções |

## Testes
- `src/engine/__tests__/bardArc.test.ts`:
  - Dado e usos da Inspiração; Fonte de Inspiração.
  - Pau pra Toda Obra (perícias e iniciativa).
  - Canção de Descanso.
  - Aptidão.
  - Contraencanto e Inspiração Superior.
  - Conhecimento e Bravura.
  - Os 8 colégios reconhecidos pelo motor.
  - Glamour: PV temporários, alvos e recursos.
  - Espadas: proficiências, estilo, Ataque Extra, Floreio (não dobra no crítico, 1× por turno) e Floreio do Mestre.
  - Sussurros: dados das Lâminas Psíquicas, gasto de Inspiração e recursos.
  - Criação: valor, tamanho, duração e Item Dançante.
  - Eloquência: Língua de Prata e recursos.
  - Espíritos: orientação, tabela de contos, Conexão Mística e conto perdido no descanso.
- `src/engine/__tests__/featureInfoCoverage.test.ts`: toda característica dos 8 colégios tem explicação.
- `e2e/clerigo-bardo.e2e.ts`:
  - Dar Inspiração gasta o dado.
  - Palavras Cortantes rola d10.
