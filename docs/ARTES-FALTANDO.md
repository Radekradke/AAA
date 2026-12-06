# Retratos que faltam: classe + raça + gênero

Conta: 12 classes × 9 raças do Livro do Jogador × 2 gêneros = **216 retratos**. Os 24 retratos atuais (`src/assets/herois/`) cobrem **22** dessas combinações, então faltam **194**.

Como foi feita a conferência dos atuais (pela aparência de cada arte; corrija aqui se alguma estiver errada):

| Retrato atual | Raça que aparece |
| --- | --- |
| Bárbaro masculino / Bárbara feminina | Meio-orc / Meio-orc |
| Bardo masculino / Barda feminina | Tiefling / Elfa (orelhas pontudas; pode ser meio-elfa) |
| Clérigo masculino / Clériga feminina | Anão / Humana |
| Druida masculino / Druida feminina | Elfo / Elfa |
| Guerreiro masculino / Guerreira feminina | Humano / Humana |
| Monge masculino / Monja feminina | Genasi do ar, pele azul (**fora das 9 raças**) / Tiefling |
| Paladino masculino / Paladina feminina | Draconato (dourado) / Draconata (dourada) |
| Patrulheiro masculino / Patrulheira feminina | Elfo / Tabaxi, felina (**fora das 9 raças**) |
| Ladino masculino / Ladina feminina | Elfo drow / Elfa drow |
| Feiticeiro masculino / Feiticeira feminina | Elfo / Elfa |
| Bruxo masculino / Bruxa feminina | Humano / Elfa |
| Mago masculino / Maga feminina | Elfo / Elfa |

Nome de arquivo sugerido: `<classe>-<raça>-<masc|fem>.webp` (ex.: `cleric-gnome-fem.webp`), no formato do guia [ARTE-PERSONAGENS.md](ARTE-PERSONAGENS.md) (3:4, fundo cinza-escuro). Hoje o app escolhe o retrato só por classe + gênero; para usar a raça também, o carregador em `src/lib/summary.ts` precisa aprender esse nome novo.

## Resumo por classe

| Classe | Já tem | Faltam |
| --- | --- | --- |
| Bárbaro | 2 | 16 |
| Bardo | 2 | 16 |
| Clérigo | 2 | 16 |
| Druida | 2 | 16 |
| Guerreiro | 2 | 16 |
| Monge | 1 | 17 |
| Paladino | 2 | 16 |
| Patrulheiro | 1 | 17 |
| Ladino | 2 | 16 |
| Feiticeiro | 2 | 16 |
| Bruxo | 2 | 16 |
| Mago | 2 | 16 |
| **Total** | **22** | **194** |

## Bárbaro (16)

| # | Raça | Gênero | Arquivo |
| --- | --- | --- | --- |
| 1 | Humano | Masculino | `barbarian-human-masc.webp` |
| 2 | Humana | Feminino | `barbarian-human-fem.webp` |
| 3 | Elfo | Masculino | `barbarian-elf-masc.webp` |
| 4 | Elfa | Feminino | `barbarian-elf-fem.webp` |
| 5 | Anão | Masculino | `barbarian-dwarf-masc.webp` |
| 6 | Anã | Feminino | `barbarian-dwarf-fem.webp` |
| 7 | Halfling | Masculino | `barbarian-halfling-masc.webp` |
| 8 | Halfling | Feminino | `barbarian-halfling-fem.webp` |
| 9 | Meio-elfo | Masculino | `barbarian-half-elf-masc.webp` |
| 10 | Meio-elfa | Feminino | `barbarian-half-elf-fem.webp` |
| 11 | Gnomo | Masculino | `barbarian-gnome-masc.webp` |
| 12 | Gnoma | Feminino | `barbarian-gnome-fem.webp` |
| 13 | Tiefling | Masculino | `barbarian-tiefling-masc.webp` |
| 14 | Tiefling | Feminino | `barbarian-tiefling-fem.webp` |
| 15 | Draconato | Masculino | `barbarian-dragonborn-masc.webp` |
| 16 | Draconata | Feminino | `barbarian-dragonborn-fem.webp` |

## Bardo (16)

| # | Raça | Gênero | Arquivo |
| --- | --- | --- | --- |
| 17 | Humano | Masculino | `bard-human-masc.webp` |
| 18 | Humana | Feminino | `bard-human-fem.webp` |
| 19 | Elfo | Masculino | `bard-elf-masc.webp` |
| 20 | Anão | Masculino | `bard-dwarf-masc.webp` |
| 21 | Anã | Feminino | `bard-dwarf-fem.webp` |
| 22 | Halfling | Masculino | `bard-halfling-masc.webp` |
| 23 | Halfling | Feminino | `bard-halfling-fem.webp` |
| 24 | Meio-elfo | Masculino | `bard-half-elf-masc.webp` |
| 25 | Meio-elfa | Feminino | `bard-half-elf-fem.webp` |
| 26 | Meio-orc | Masculino | `bard-half-orc-masc.webp` |
| 27 | Meio-orc | Feminino | `bard-half-orc-fem.webp` |
| 28 | Gnomo | Masculino | `bard-gnome-masc.webp` |
| 29 | Gnoma | Feminino | `bard-gnome-fem.webp` |
| 30 | Tiefling | Feminino | `bard-tiefling-fem.webp` |
| 31 | Draconato | Masculino | `bard-dragonborn-masc.webp` |
| 32 | Draconata | Feminino | `bard-dragonborn-fem.webp` |

## Clérigo (16)

| # | Raça | Gênero | Arquivo |
| --- | --- | --- | --- |
| 33 | Humano | Masculino | `cleric-human-masc.webp` |
| 34 | Elfo | Masculino | `cleric-elf-masc.webp` |
| 35 | Elfa | Feminino | `cleric-elf-fem.webp` |
| 36 | Anã | Feminino | `cleric-dwarf-fem.webp` |
| 37 | Halfling | Masculino | `cleric-halfling-masc.webp` |
| 38 | Halfling | Feminino | `cleric-halfling-fem.webp` |
| 39 | Meio-elfo | Masculino | `cleric-half-elf-masc.webp` |
| 40 | Meio-elfa | Feminino | `cleric-half-elf-fem.webp` |
| 41 | Meio-orc | Masculino | `cleric-half-orc-masc.webp` |
| 42 | Meio-orc | Feminino | `cleric-half-orc-fem.webp` |
| 43 | Gnomo | Masculino | `cleric-gnome-masc.webp` |
| 44 | Gnoma | Feminino | `cleric-gnome-fem.webp` |
| 45 | Tiefling | Masculino | `cleric-tiefling-masc.webp` |
| 46 | Tiefling | Feminino | `cleric-tiefling-fem.webp` |
| 47 | Draconato | Masculino | `cleric-dragonborn-masc.webp` |
| 48 | Draconata | Feminino | `cleric-dragonborn-fem.webp` |

## Druida (16)

| # | Raça | Gênero | Arquivo |
| --- | --- | --- | --- |
| 49 | Humano | Masculino | `druid-human-masc.webp` |
| 50 | Humana | Feminino | `druid-human-fem.webp` |
| 51 | Anão | Masculino | `druid-dwarf-masc.webp` |
| 52 | Anã | Feminino | `druid-dwarf-fem.webp` |
| 53 | Halfling | Masculino | `druid-halfling-masc.webp` |
| 54 | Halfling | Feminino | `druid-halfling-fem.webp` |
| 55 | Meio-elfo | Masculino | `druid-half-elf-masc.webp` |
| 56 | Meio-elfa | Feminino | `druid-half-elf-fem.webp` |
| 57 | Meio-orc | Masculino | `druid-half-orc-masc.webp` |
| 58 | Meio-orc | Feminino | `druid-half-orc-fem.webp` |
| 59 | Gnomo | Masculino | `druid-gnome-masc.webp` |
| 60 | Gnoma | Feminino | `druid-gnome-fem.webp` |
| 61 | Tiefling | Masculino | `druid-tiefling-masc.webp` |
| 62 | Tiefling | Feminino | `druid-tiefling-fem.webp` |
| 63 | Draconato | Masculino | `druid-dragonborn-masc.webp` |
| 64 | Draconata | Feminino | `druid-dragonborn-fem.webp` |

## Guerreiro (16)

| # | Raça | Gênero | Arquivo |
| --- | --- | --- | --- |
| 65 | Elfo | Masculino | `fighter-elf-masc.webp` |
| 66 | Elfa | Feminino | `fighter-elf-fem.webp` |
| 67 | Anão | Masculino | `fighter-dwarf-masc.webp` |
| 68 | Anã | Feminino | `fighter-dwarf-fem.webp` |
| 69 | Halfling | Masculino | `fighter-halfling-masc.webp` |
| 70 | Halfling | Feminino | `fighter-halfling-fem.webp` |
| 71 | Meio-elfo | Masculino | `fighter-half-elf-masc.webp` |
| 72 | Meio-elfa | Feminino | `fighter-half-elf-fem.webp` |
| 73 | Meio-orc | Masculino | `fighter-half-orc-masc.webp` |
| 74 | Meio-orc | Feminino | `fighter-half-orc-fem.webp` |
| 75 | Gnomo | Masculino | `fighter-gnome-masc.webp` |
| 76 | Gnoma | Feminino | `fighter-gnome-fem.webp` |
| 77 | Tiefling | Masculino | `fighter-tiefling-masc.webp` |
| 78 | Tiefling | Feminino | `fighter-tiefling-fem.webp` |
| 79 | Draconato | Masculino | `fighter-dragonborn-masc.webp` |
| 80 | Draconata | Feminino | `fighter-dragonborn-fem.webp` |

## Monge (17)

| # | Raça | Gênero | Arquivo |
| --- | --- | --- | --- |
| 81 | Humano | Masculino | `monk-human-masc.webp` |
| 82 | Humana | Feminino | `monk-human-fem.webp` |
| 83 | Elfo | Masculino | `monk-elf-masc.webp` |
| 84 | Elfa | Feminino | `monk-elf-fem.webp` |
| 85 | Anão | Masculino | `monk-dwarf-masc.webp` |
| 86 | Anã | Feminino | `monk-dwarf-fem.webp` |
| 87 | Halfling | Masculino | `monk-halfling-masc.webp` |
| 88 | Halfling | Feminino | `monk-halfling-fem.webp` |
| 89 | Meio-elfo | Masculino | `monk-half-elf-masc.webp` |
| 90 | Meio-elfa | Feminino | `monk-half-elf-fem.webp` |
| 91 | Meio-orc | Masculino | `monk-half-orc-masc.webp` |
| 92 | Meio-orc | Feminino | `monk-half-orc-fem.webp` |
| 93 | Gnomo | Masculino | `monk-gnome-masc.webp` |
| 94 | Gnoma | Feminino | `monk-gnome-fem.webp` |
| 95 | Tiefling | Masculino | `monk-tiefling-masc.webp` |
| 96 | Draconato | Masculino | `monk-dragonborn-masc.webp` |
| 97 | Draconata | Feminino | `monk-dragonborn-fem.webp` |

## Paladino (16)

| # | Raça | Gênero | Arquivo |
| --- | --- | --- | --- |
| 98 | Humano | Masculino | `paladin-human-masc.webp` |
| 99 | Humana | Feminino | `paladin-human-fem.webp` |
| 100 | Elfo | Masculino | `paladin-elf-masc.webp` |
| 101 | Elfa | Feminino | `paladin-elf-fem.webp` |
| 102 | Anão | Masculino | `paladin-dwarf-masc.webp` |
| 103 | Anã | Feminino | `paladin-dwarf-fem.webp` |
| 104 | Halfling | Masculino | `paladin-halfling-masc.webp` |
| 105 | Halfling | Feminino | `paladin-halfling-fem.webp` |
| 106 | Meio-elfo | Masculino | `paladin-half-elf-masc.webp` |
| 107 | Meio-elfa | Feminino | `paladin-half-elf-fem.webp` |
| 108 | Meio-orc | Masculino | `paladin-half-orc-masc.webp` |
| 109 | Meio-orc | Feminino | `paladin-half-orc-fem.webp` |
| 110 | Gnomo | Masculino | `paladin-gnome-masc.webp` |
| 111 | Gnoma | Feminino | `paladin-gnome-fem.webp` |
| 112 | Tiefling | Masculino | `paladin-tiefling-masc.webp` |
| 113 | Tiefling | Feminino | `paladin-tiefling-fem.webp` |

## Patrulheiro (17)

| # | Raça | Gênero | Arquivo |
| --- | --- | --- | --- |
| 114 | Humano | Masculino | `ranger-human-masc.webp` |
| 115 | Humana | Feminino | `ranger-human-fem.webp` |
| 116 | Elfa | Feminino | `ranger-elf-fem.webp` |
| 117 | Anão | Masculino | `ranger-dwarf-masc.webp` |
| 118 | Anã | Feminino | `ranger-dwarf-fem.webp` |
| 119 | Halfling | Masculino | `ranger-halfling-masc.webp` |
| 120 | Halfling | Feminino | `ranger-halfling-fem.webp` |
| 121 | Meio-elfo | Masculino | `ranger-half-elf-masc.webp` |
| 122 | Meio-elfa | Feminino | `ranger-half-elf-fem.webp` |
| 123 | Meio-orc | Masculino | `ranger-half-orc-masc.webp` |
| 124 | Meio-orc | Feminino | `ranger-half-orc-fem.webp` |
| 125 | Gnomo | Masculino | `ranger-gnome-masc.webp` |
| 126 | Gnoma | Feminino | `ranger-gnome-fem.webp` |
| 127 | Tiefling | Masculino | `ranger-tiefling-masc.webp` |
| 128 | Tiefling | Feminino | `ranger-tiefling-fem.webp` |
| 129 | Draconato | Masculino | `ranger-dragonborn-masc.webp` |
| 130 | Draconata | Feminino | `ranger-dragonborn-fem.webp` |

## Ladino (16)

| # | Raça | Gênero | Arquivo |
| --- | --- | --- | --- |
| 131 | Humano | Masculino | `rogue-human-masc.webp` |
| 132 | Humana | Feminino | `rogue-human-fem.webp` |
| 133 | Anão | Masculino | `rogue-dwarf-masc.webp` |
| 134 | Anã | Feminino | `rogue-dwarf-fem.webp` |
| 135 | Halfling | Masculino | `rogue-halfling-masc.webp` |
| 136 | Halfling | Feminino | `rogue-halfling-fem.webp` |
| 137 | Meio-elfo | Masculino | `rogue-half-elf-masc.webp` |
| 138 | Meio-elfa | Feminino | `rogue-half-elf-fem.webp` |
| 139 | Meio-orc | Masculino | `rogue-half-orc-masc.webp` |
| 140 | Meio-orc | Feminino | `rogue-half-orc-fem.webp` |
| 141 | Gnomo | Masculino | `rogue-gnome-masc.webp` |
| 142 | Gnoma | Feminino | `rogue-gnome-fem.webp` |
| 143 | Tiefling | Masculino | `rogue-tiefling-masc.webp` |
| 144 | Tiefling | Feminino | `rogue-tiefling-fem.webp` |
| 145 | Draconato | Masculino | `rogue-dragonborn-masc.webp` |
| 146 | Draconata | Feminino | `rogue-dragonborn-fem.webp` |

## Feiticeiro (16)

| # | Raça | Gênero | Arquivo |
| --- | --- | --- | --- |
| 147 | Humano | Masculino | `sorcerer-human-masc.webp` |
| 148 | Humana | Feminino | `sorcerer-human-fem.webp` |
| 149 | Anão | Masculino | `sorcerer-dwarf-masc.webp` |
| 150 | Anã | Feminino | `sorcerer-dwarf-fem.webp` |
| 151 | Halfling | Masculino | `sorcerer-halfling-masc.webp` |
| 152 | Halfling | Feminino | `sorcerer-halfling-fem.webp` |
| 153 | Meio-elfo | Masculino | `sorcerer-half-elf-masc.webp` |
| 154 | Meio-elfa | Feminino | `sorcerer-half-elf-fem.webp` |
| 155 | Meio-orc | Masculino | `sorcerer-half-orc-masc.webp` |
| 156 | Meio-orc | Feminino | `sorcerer-half-orc-fem.webp` |
| 157 | Gnomo | Masculino | `sorcerer-gnome-masc.webp` |
| 158 | Gnoma | Feminino | `sorcerer-gnome-fem.webp` |
| 159 | Tiefling | Masculino | `sorcerer-tiefling-masc.webp` |
| 160 | Tiefling | Feminino | `sorcerer-tiefling-fem.webp` |
| 161 | Draconato | Masculino | `sorcerer-dragonborn-masc.webp` |
| 162 | Draconata | Feminino | `sorcerer-dragonborn-fem.webp` |

## Bruxo (16)

| # | Raça | Gênero | Arquivo |
| --- | --- | --- | --- |
| 163 | Humana | Feminino | `warlock-human-fem.webp` |
| 164 | Elfo | Masculino | `warlock-elf-masc.webp` |
| 165 | Anão | Masculino | `warlock-dwarf-masc.webp` |
| 166 | Anã | Feminino | `warlock-dwarf-fem.webp` |
| 167 | Halfling | Masculino | `warlock-halfling-masc.webp` |
| 168 | Halfling | Feminino | `warlock-halfling-fem.webp` |
| 169 | Meio-elfo | Masculino | `warlock-half-elf-masc.webp` |
| 170 | Meio-elfa | Feminino | `warlock-half-elf-fem.webp` |
| 171 | Meio-orc | Masculino | `warlock-half-orc-masc.webp` |
| 172 | Meio-orc | Feminino | `warlock-half-orc-fem.webp` |
| 173 | Gnomo | Masculino | `warlock-gnome-masc.webp` |
| 174 | Gnoma | Feminino | `warlock-gnome-fem.webp` |
| 175 | Tiefling | Masculino | `warlock-tiefling-masc.webp` |
| 176 | Tiefling | Feminino | `warlock-tiefling-fem.webp` |
| 177 | Draconato | Masculino | `warlock-dragonborn-masc.webp` |
| 178 | Draconata | Feminino | `warlock-dragonborn-fem.webp` |

## Mago (16)

| # | Raça | Gênero | Arquivo |
| --- | --- | --- | --- |
| 179 | Humano | Masculino | `wizard-human-masc.webp` |
| 180 | Humana | Feminino | `wizard-human-fem.webp` |
| 181 | Anão | Masculino | `wizard-dwarf-masc.webp` |
| 182 | Anã | Feminino | `wizard-dwarf-fem.webp` |
| 183 | Halfling | Masculino | `wizard-halfling-masc.webp` |
| 184 | Halfling | Feminino | `wizard-halfling-fem.webp` |
| 185 | Meio-elfo | Masculino | `wizard-half-elf-masc.webp` |
| 186 | Meio-elfa | Feminino | `wizard-half-elf-fem.webp` |
| 187 | Meio-orc | Masculino | `wizard-half-orc-masc.webp` |
| 188 | Meio-orc | Feminino | `wizard-half-orc-fem.webp` |
| 189 | Gnomo | Masculino | `wizard-gnome-masc.webp` |
| 190 | Gnoma | Feminino | `wizard-gnome-fem.webp` |
| 191 | Tiefling | Masculino | `wizard-tiefling-masc.webp` |
| 192 | Tiefling | Feminino | `wizard-tiefling-fem.webp` |
| 193 | Draconato | Masculino | `wizard-dragonborn-masc.webp` |
| 194 | Draconata | Feminino | `wizard-dragonborn-fem.webp` |
