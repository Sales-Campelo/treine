/**
 * Exercícios pedidos nos treinos da pasta exerciciosGifs/_Treino_Calistenia-001 que não existem na
 * free-exercise-db. Não têm imagem: o player mostra só o nome do exercício.
 */
import { Level, MuscleId } from '../../domain/types';
import { ARGOLAS, BANCO, BARRA, c, CaliPt, PARALELAS, PAREDE, PC } from './types';

export interface CaliCustom extends CaliPt {
  level: Level;
  primary: MuscleId[];
  secondary: MuscleId[];
}

const x = (pt: CaliPt, level: Level, primary: MuscleId[], secondary: MuscleId[] = []): CaliCustom => ({ ...pt, level, primary, secondary });
const B: Level = 'beginner';
const I: Level = 'intermediate';
const A: Level = 'advanced';

export const CUSTOM: CaliCustom[] = [
  // ------------------------------------------------------------ aquecimento
  x(c('polichinelo', 'Polichinelo', ['cardio', 'mobility'], [PC], 'Ritmo constante, aterrissando na ponta dos pés.', [
    'Em pé, pés juntos e braços ao lado do corpo.',
    'Salte abrindo as pernas e levando os braços acima da cabeça.',
    'Salte de volta à posição inicial e repita.',
  ]), B, ['calves', 'side_delts'], ['quads', 'glutes']),
  x(c('joelho_alto', 'Joelho alto (corrida estacionária)', ['cardio'], [PC], 'Joelhos na altura do quadril e braços acompanhando.', [
    'Corra no lugar elevando os joelhos até a altura do quadril.',
    'Mantenha o tronco ereto e o apoio na ponta dos pés.',
  ]), B, ['quads'], ['calves', 'abs']),
  x(c('calcanhar_alto', 'Calcanhar no glúteo (corrida estacionária)', ['cardio'], [PC], 'Leve os calcanhares aos glúteos num ritmo rápido.', [
    'Corra no lugar flexionando os joelhos.',
    'Tente tocar os calcanhares nos glúteos a cada passada.',
  ]), B, ['hamstrings'], ['calves']),
  x(c('protracao_escapular', 'Protração escapular (prancha)', ['shoulders', 'back'], [PC], 'Braços sempre estendidos: só as escápulas se movem.', [
    'Em prancha alta, braços estendidos.',
    'Deixe o peito descer aproximando as escápulas, sem dobrar os cotovelos.',
    'Empurre o chão afastando as escápulas e arredondando a parte alta das costas.',
  ]), B, ['chest', 'front_delts'], ['abs']),
  x(c('retracao_escapular', 'Retração escapular (barra australiana)', ['back'], [BARRA], 'Braços estendidos: puxe só com as escápulas.', [
    'Pendure-se na barra baixa com o corpo inclinado, braços estendidos.',
    'Aproxime as escápulas elevando levemente o peito.',
    'Solte devagar e repita.',
  ]), B, ['upper_back'], ['rear_delts']),
  x(c('retracao_argolas', 'Retração escapular nas argolas', ['back'], [ARGOLAS], 'Mantenha os cotovelos estendidos durante todo o movimento.', [
    'Segure as argolas com o corpo inclinado para trás.',
    'Aproxime as escápulas sem flexionar os cotovelos.',
    'Volte devagar e repita.',
  ]), B, ['upper_back'], ['rear_delts']),
  x(c('cocoras', 'Cócoras (agachamento profundo)', ['mobility', 'legs'], [PC], 'Calcanhares no chão e peito aberto.', [
    'Desça até o agachamento mais profundo possível, calcanhares apoiados.',
    'Empurre os joelhos para fora com os cotovelos e segure.',
  ], true), B, ['quads', 'glutes'], ['adductors']),
  x(c('alongamento_posterior_caminhada', 'Alongamento posterior caminhando', ['mobility', 'legs'], [PC], 'Perna da frente estendida e coluna neutra.', [
    'Dê um passo à frente com o calcanhar no chão e os dedos para cima.',
    'Incline o tronco à frente levando as mãos ao pé, alongando o posterior.',
    'Dê o próximo passo com a outra perna e repita.',
  ]), B, ['hamstrings'], ['calves']),
  x(c('alongamento_balistico_posterior', 'Alongamento balístico de posterior', ['mobility', 'legs'], [PC], 'Balanços controlados, sem trancos no fim do movimento.', [
    'Em pé, pernas estendidas.',
    'Desça o tronco tocando as mãos em direção aos pés e suba, em ritmo contínuo.',
  ]), B, ['hamstrings'], ['lower_back']),
  x(c('rotacao_tronco', 'Rotação de tronco', ['mobility', 'core'], [PC], 'Quadril parado: quem gira é o tronco.', [
    'Em pé, pés na largura dos ombros e braços abertos.',
    'Gire o tronco para um lado e para o outro de forma alternada.',
  ]), B, ['obliques'], ['abs']),
  x(c('rotacao_externa_quadril', 'Rotação externa de quadril', ['mobility', 'legs'], [PC], 'Abra o joelho para fora num círculo amplo.', [
    'Em pé, eleve um joelho à frente.',
    'Leve-o para o lado num movimento circular e volte o pé ao chão.',
    'Repita do outro lado.',
  ]), B, ['glutes'], ['adductors']),
  x(c('rotacao_cruzada', 'Rotação cruzada (toque no pé oposto)', ['mobility', 'core'], [PC], 'Gire o tronco levando a mão ao pé oposto.', [
    'Em pé, pernas afastadas e braços abertos.',
    'Flexione o tronco girando para tocar a mão no pé oposto.',
    'Volte e alterne os lados.',
  ]), B, ['obliques'], ['hamstrings']),
  x(c('salto_na_linha', 'Salto na linha', ['plyo', 'calves'], [PC], 'Saltos curtos e rápidos na ponta dos pés.', [
    'Fique ao lado de uma linha no chão com os pés juntos.',
    'Salte de um lado para o outro da linha rapidamente.',
  ]), B, ['calves'], ['quads']),
  x(c('burpee_classico', 'Burpee', ['cardio', 'plyo', 'chest'], [PC], 'Mantenha o abdômen firme ao lançar as pernas para trás.', [
    'Em pé, agache e apoie as mãos no chão.',
    'Lance as pernas para trás até a prancha e faça uma flexão.',
    'Traga os pés de volta às mãos e salte com os braços acima da cabeça.',
  ]), B, ['quads', 'chest'], ['triceps', 'abs', 'calves']),
  x(c('prancha_abre_fecha', 'Prancha abre e fecha', ['core', 'cardio'], [PC], 'Quadril estável enquanto as pernas abrem e fecham.', [
    'Em prancha (alta ou nos antebraços).',
    'Salte abrindo as pernas e salte de volta fechando, como um polichinelo.',
  ]), B, ['abs'], ['front_delts', 'glutes']),
  x(c('prancha_tocando_ombros', 'Prancha tocando os ombros', ['core', 'shoulders'], [PC], 'Afaste um pouco os pés para o quadril não balançar.', [
    'Em prancha alta, braços estendidos.',
    'Tire uma mão do chão e toque o ombro oposto.',
    'Volte e alterne os lados.',
  ]), B, ['abs', 'obliques'], ['front_delts']),
  x(c('prancha_com_balanco', 'Prancha isométrica com balanço', ['core'], [PC], 'Balance o corpo à frente e atrás mantendo a linha reta.', [
    'Em prancha nos antebraços.',
    'Desloque o corpo levemente à frente e atrás pelos pés, sem perder o alinhamento.',
  ], true), I, ['abs'], ['front_delts']),
  x(c('suspensao_ativa', 'Suspensão ativa na barra', ['back', 'shoulders'], [BARRA], 'Ombros longe das orelhas: escápulas deprimidas.', [
    'Pendure-se na barra com os braços estendidos.',
    'Puxe os ombros para baixo, afastando-os das orelhas, e segure.',
  ], true), B, ['lats'], ['forearms', 'upper_back']),
  x(c('muscle_up_pulando', 'Muscle-up pulando (barra baixa)', ['back', 'chest'], [BARRA], 'Use o salto para passar o peito por cima da barra.', [
    'Em uma barra na altura do peito, segure com pegada pronada.',
    'Salte puxando a barra em direção ao quadril.',
    'Passe o tronco por cima e estenda os braços no topo.',
  ]), I, ['lats', 'triceps'], ['chest']),

  // ---------------------------------------------------------------- empurrar
  x(c('flexao_joelhos', 'Flexão com joelhos apoiados', ['chest', 'triceps'], [PC], 'Linha reta dos joelhos à cabeça.', [
    'Apoie mãos e joelhos no chão, quadril alinhado.',
    'Desça o peito até perto do chão e empurre de volta.',
  ]), B, ['chest'], ['triceps', 'front_delts']),
  x(c('flexao_diamante_joelhos', 'Flexão diamante com joelhos', ['triceps', 'chest'], [PC], 'Mãos formando um diamante sob o peito.', [
    'Com os joelhos apoiados, junte as mãos formando um diamante.',
    'Desça com os cotovelos rentes ao corpo e empurre de volta.',
  ]), B, ['triceps'], ['chest']),
  x(c('flexao_hindu', 'Flexão hindu', ['chest', 'shoulders'], [PC], 'Movimento em onda: mergulhe e suba o peito.', [
    'Comece em V invertido, quadril alto.',
    'Desça o peito rente ao chão à frente das mãos, como num mergulho.',
    'Estenda os braços com o peito para cima e volte ao V.',
  ]), I, ['chest', 'front_delts'], ['triceps', 'lower_back']),
  x(c('flexao_pike', 'Flexão pike', ['shoulders', 'triceps'], [PC], 'Quadril alto e cabeça indo à frente das mãos.', [
    'Em V invertido, mãos um pouco mais abertas que os ombros.',
    'Flexione os cotovelos levando a cabeça em direção ao chão.',
    'Empurre de volta até estender os braços.',
  ]), I, ['front_delts'], ['triceps', 'side_delts']),
  x(c('flexao_arqueiro', 'Flexão arqueiro', ['chest'], [PC], 'O braço estendido só dá apoio; o outro faz a força.', [
    'Em prancha com as mãos bem abertas.',
    'Desça para um lado flexionando esse cotovelo e mantendo o outro braço estendido.',
    'Empurre de volta e alterne os lados.',
  ]), A, ['chest'], ['triceps', 'front_delts']),
  x(c('flexao_hannibal', 'Flexão Hannibal', ['chest', 'triceps'], [PC], 'Desça devagar e controle a transição dos braços.', [
    'Em prancha alta.',
    'Desça até os antebraços apoiarem no chão, um de cada vez.',
    'Volte para a prancha alta empurrando com uma mão de cada vez.',
  ]), I, ['triceps'], ['chest', 'abs']),
  x(c('flexao_superman', 'Flexão Superman', ['chest', 'plyo'], [PC], 'Exploda forte para tirar mãos e pés do chão.', [
    'Em prancha alta, desça o peito.',
    'Empurre explosivamente estendendo braços à frente (e pernas, na versão completa) no ar.',
    'Aterrisse de volta na prancha com os cotovelos levemente flexionados.',
  ]), A, ['chest'], ['triceps', 'front_delts', 'abs']),
  x(c('flexao_explosiva_inclinada', 'Flexão explosiva inclinada', ['chest', 'plyo'], [BANCO], 'Mãos elevadas reduzem a carga: comece por aqui.', [
    'Apoie as mãos num banco ou superfície elevada.',
    'Desça o peito e empurre explosivamente tirando as mãos do apoio.',
    'Volte as mãos ao apoio com os cotovelos macios.',
  ]), B, ['chest'], ['triceps', 'front_delts']),
  x(c('flexao_explosiva_palma', 'Flexão explosiva com palma', ['chest', 'plyo'], [PC], 'Só bata palma quando já tirar as mãos com segurança.', [
    'Em prancha alta, desça o peito.',
    'Empurre explosivamente, bata uma palma no ar.',
    'Aterrisse com os cotovelos levemente flexionados.',
  ]), I, ['chest'], ['triceps', 'front_delts']),
  x(c('triceps_banco_pe_elevado', 'Tríceps no banco com pés elevados', ['triceps'], [BANCO], 'Desça até 90° nos cotovelos, ombros longe das orelhas.', [
    'Mãos num banco atrás de você e pés apoiados em outro banco à frente.',
    'Flexione os cotovelos descendo o quadril.',
    'Estenda os braços para subir.',
  ]), I, ['triceps'], ['chest', 'front_delts']),
  x(c('mergulho_negativo', 'Mergulho negativo nas paralelas', ['triceps', 'chest'], [PARALELAS], 'Desça em 3–5 s; suba com ajuda dos pés.', [
    'Suba nas paralelas com os braços estendidos (pule se precisar).',
    'Desça bem devagar até os cotovelos passarem de 90°.',
    'Apoie os pés e volte ao topo para a próxima.',
  ]), B, ['triceps', 'chest'], ['front_delts']),
  x(c('mergulho_na_barra', 'Mergulho na barra reta', ['triceps', 'chest'], [BARRA], 'Incline o tronco à frente e mantenha a barra perto do quadril.', [
    'Apoie-se sobre a barra com os braços estendidos.',
    'Flexione os cotovelos levando o peito em direção à barra.',
    'Empurre de volta até estender os braços.',
  ]), I, ['triceps'], ['chest', 'front_delts']),
  x(c('handstand_parede', 'Parada de mão na parede', ['shoulders', 'core'], [PAREDE], 'Empurre o chão e mantenha o corpo alinhado.', [
    'De costas para a parede, apoie as mãos no chão e suba as pernas na parede.',
    'Estenda os braços, encaixe o quadril e segure.',
  ], true), I, ['front_delts'], ['triceps', 'abs', 'traps']),
  x(c('escalada_parede', 'Escalada na parede (Wall Walk)', ['shoulders', 'core'], [PAREDE], 'Suba devagar e mantenha o abdômen firme.', [
    'Em prancha com os pés junto à parede.',
    'Suba os pés pela parede enquanto aproxima as mãos dela.',
    'Chegue perto da parada de mão e desça pelo mesmo caminho.',
  ]), I, ['front_delts'], ['triceps', 'abs']),
  x(c('frogstand', 'Frogstand (equilíbrio do sapo)', ['shoulders', 'core'], [PC], 'Olhe um pouco à frente das mãos e transfira o peso devagar.', [
    'Agache e apoie as mãos no chão, na largura dos ombros.',
    'Apoie os joelhos na parte de trás dos braços (cotovelos flexionados).',
    'Incline à frente até os pés saírem do chão e segure o equilíbrio.',
  ], true), I, ['front_delts'], ['forearms', 'abs', 'triceps']),
  x(c('elbow_press', 'Elbow press (prancha alta para cotovelos)', ['triceps', 'core'], [PC], 'Segure a posição pelos segundos pedidos.', [
    'Em prancha nos antebraços.',
    'Empurre o chão com os antebraços, contraindo tríceps e abdômen, e segure.',
  ], true), I, ['triceps'], ['abs']),
  x(c('shoulder_flag', 'Shoulder flag', ['core', 'shoulders'], [PC], 'Comece grupado e estenda as pernas aos poucos.', [
    'Deite de lado apoiando o ombro no chão e segure um apoio firme acima da cabeça.',
    'Eleve o corpo lateralmente mantendo só o ombro em contato.',
    'Segure grupado, em L ou com uma perna, conforme o nível.',
  ], true), A, ['obliques'], ['lats', 'abs']),

  // ----------------------------------------------------------------- puxar
  x(c('barra_australiana_joelho_flexionado', 'Barra australiana com joelhos flexionados', ['back'], [BARRA], 'Pés apoiados mais perto reduzem a carga.', [
    'Pendure-se na barra baixa com joelhos flexionados e pés no chão.',
    'Puxe o peito até a barra contraindo as escápulas.',
    'Desça com controle.',
  ]), B, ['upper_back', 'lats'], ['biceps']),
  x(c('barra_australiana_supinada', 'Barra australiana supinada', ['back', 'biceps'], [BARRA], 'Palmas para você: mais bíceps no movimento.', [
    'Pendure-se na barra baixa com pegada supinada e o corpo reto.',
    'Puxe o peito até a barra.',
    'Desça devagar.',
  ]), B, ['lats', 'biceps'], ['upper_back']),
  x(c('barra_australiana_neutra', 'Barra australiana pegada neutra', ['back'], [BARRA], 'Palmas uma de frente para a outra e cotovelos rentes.', [
    'Pendure-se em pegada neutra (argolas ou barras paralelas) com o corpo reto.',
    'Puxe o peito em direção às mãos.',
    'Desça com controle. Eleve os pés para dificultar.',
  ]), B, ['upper_back', 'lats'], ['biceps']),
  x(c('barra_australiana_explosiva', 'Barra australiana explosiva', ['back', 'plyo'], [BARRA], 'Puxe rápido o suficiente para soltar as mãos no topo.', [
    'Em posição de barra australiana.',
    'Puxe explosivamente, solte as mãos no topo e troque a pegada (abre e fecha).',
    'Segure de novo e desça com controle.',
  ]), I, ['lats', 'upper_back'], ['biceps']),
  x(c('rosca_biceps_corporal', 'Rosca bíceps com peso corporal', ['biceps'], [BARRA], 'Só os cotovelos dobram: corpo rígido como uma prancha.', [
    'Pendure-se na barra baixa com pegada supinada e corpo inclinado.',
    'Flexione os cotovelos levando a testa em direção à barra.',
    'Volte devagar. Versão unilateral: use um braço só.',
  ]), I, ['biceps'], ['forearms']),
  x(c('posterior_ombros_argola', 'Posterior de ombros nas argolas', ['shoulders', 'back'], [ARGOLAS], 'Braços quase estendidos, abrindo em "T".', [
    'Segure as argolas com o corpo inclinado para trás e braços à frente.',
    'Abra os braços para os lados puxando o corpo para cima.',
    'Volte devagar.',
  ]), I, ['rear_delts'], ['upper_back']),
  x(c('barra_supinada_negativa', 'Barra supinada negativa', ['back', 'biceps'], [BARRA], 'Desça em 3–5 s, sem despencar no fim.', [
    'Comece com o queixo acima da barra (pule ou suba num banco), pegada supinada.',
    'Desça bem devagar até estender os braços.',
  ]), B, ['lats', 'biceps'], ['upper_back']),
  x(c('barra_pronada_negativa', 'Barra pronada negativa', ['back'], [BARRA], 'Controle toda a descida até os braços estenderem.', [
    'Comece com o queixo acima da barra (pule ou suba num banco), pegada pronada.',
    'Desça bem devagar até estender os braços.',
  ]), B, ['lats'], ['biceps', 'upper_back']),
  x(c('barra_commando', 'Barra Commando', ['back', 'biceps'], [BARRA], 'Alterne o lado da cabeça a cada repetição.', [
    'Segure a barra com as mãos juntas, uma de cada lado, corpo perpendicular à barra.',
    'Puxe levando a cabeça para um lado da barra.',
    'Desça e na próxima leve a cabeça para o outro lado.',
  ]), I, ['lats', 'biceps'], ['forearms']),
  x(c('barra_pronada_explosiva', 'Barra pronada explosiva', ['back', 'plyo'], [BARRA], 'Puxe o peito à barra o mais rápido possível.', [
    'Pendurado com pegada pronada.',
    'Puxe de forma explosiva levando o peito até a barra.',
    'Desça com controle.',
  ]), A, ['lats'], ['biceps', 'upper_back']),
  x(c('barra_reloginho', 'Barra reloginho (giro)', ['back'], [BARRA], 'Mantenha o queixo acima da barra durante o giro.', [
    'Suba na barra com pegada pronada.',
    'No topo, desloque o corpo para um lado e para o outro em volta da barra.',
    'Desça com controle.',
  ]), A, ['lats'], ['biceps', 'abs']),
  x(c('skin_the_cat', 'Skin the cat', ['back', 'shoulders', 'mobility'], [ARGOLAS], 'Gire devagar e pare onde o ombro permitir.', [
    'Pendure-se nas argolas ou barra.',
    'Leve as pernas por entre os braços girando o corpo para trás.',
    'Desça até onde a mobilidade permitir e volte pelo mesmo caminho.',
  ]), I, ['lats', 'front_delts'], ['abs', 'biceps']),
  x(c('back_lever_grupado', 'Back lever grupado', ['back', 'core'], [ARGOLAS], 'Joelhos ao peito e quadril alinhado ao tronco.', [
    'Pendurado, gire o corpo para trás como no skin the cat.',
    'Pare com o corpo grupado e paralelo ao chão.',
    'Segure e volte com controle.',
  ], true), A, ['lats', 'front_delts'], ['biceps', 'abs']),
  x(c('back_lever', 'Back lever', ['back', 'core'], [ARGOLAS], 'Progrida: grupado → avançado → uma perna → completo.', [
    'Pendurado, gire para trás até ficar de costas para o chão.',
    'Estenda o corpo (ou uma perna) paralelo ao chão.',
    'Segure e volte com controle.',
  ], true), A, ['lats', 'front_delts'], ['biceps', 'abs', 'lower_back']),
  x(c('front_lever_grupado', 'Front lever grupado', ['back', 'core'], [BARRA], 'Braços estendidos e escápulas puxadas para baixo.', [
    'Pendurado na barra, leve os joelhos ao peito.',
    'Puxe com os braços estendidos até o tronco ficar paralelo ao chão.',
    'Segure (hold) ou suba e desça (pull).',
  ], true), A, ['lats'], ['abs', 'upper_back']),
  x(c('oitava', 'Oitava (barra)', ['back', 'core'], [BARRA], 'Comece com auxílio e progrida para a versão em suspensão.', [
    'Execute com auxílio, pulando ou totalmente em suspensão, conforme o nível.',
    'Mantenha o controle do corpo e os braços firmes na barra.',
  ]), A, ['lats'], ['abs', 'biceps']),

  // -------------------------------------------------------------- abdômen
  x(c('elevacao_pernas_solo', 'Elevação de pernas no solo', ['core'], [PC], 'Lombar colada ao chão durante toda a descida.', [
    'Deite de costas com as pernas estendidas e as mãos ao lado do corpo.',
    'Eleve as pernas até 90°.',
    'Desça devagar sem tocar os pés no chão.',
  ]), B, ['abs'], ['obliques']),
  x(c('elevacao_joelhos_isometria', 'Elevação de joelhos com isometria', ['core'], [BARRA], 'Segure os joelhos no alto pelos segundos pedidos.', [
    'Pendurado (ou nas paralelas), eleve os joelhos ao peito.',
    'Segure no topo por alguns segundos.',
    'Desça com controle.',
  ]), B, ['abs'], ['obliques', 'forearms']),
  x(c('abdominal_unilateral', 'Abdominal unilateral', ['core'], [PC], 'Gire levando o ombro em direção ao joelho oposto.', [
    'Deitado, uma perna flexionada e a outra estendida.',
    'Suba o tronco girando em direção ao joelho flexionado.',
    'Desça e faça todas de um lado antes de trocar.',
  ]), B, ['obliques'], ['abs']),
  x(c('abdominal_toe_touch', 'Abdominal toe touch', ['core'], [PC], 'Pernas para o teto e queixo afastado do peito.', [
    'Deite de costas com as pernas estendidas para o teto.',
    'Suba o tronco tentando tocar as mãos nos pés.',
    'Desça devagar.',
  ]), B, ['abs'], []),
  x(c('abdominal_parabrisa', 'Parabrisa no solo', ['core'], [PC], 'Ombros colados no chão enquanto as pernas giram.', [
    'Deite de costas com braços abertos e pernas elevadas a 90°.',
    'Leve as pernas juntas para um lado, sem tocar o chão.',
    'Volte ao centro e vá para o outro lado.',
  ]), I, ['obliques'], ['abs']),
  x(c('abdominal_canoinha', 'Canoinha (Hollow Body)', ['core'], [PC], 'Lombar colada ao chão; quanto mais estendido, mais difícil.', [
    'Deite de costas e tire ombros e pernas do chão.',
    'Braços estendidos acima da cabeça e corpo em forma de canoa.',
    'Segure ou balance mantendo a posição.',
  ], true), I, ['abs'], ['obliques']),
  x(c('boat_pose', 'Boat pose (postura do barco)', ['core'], [PC], 'Peito aberto e coluna longa, sem arredondar.', [
    'Sentado, incline o tronco para trás e eleve as pernas.',
    'Equilibre-se nos glúteos formando um V e segure.',
  ], true), B, ['abs'], ['obliques']),
  x(c('bird_dog', 'Bird dog', ['core', 'back'], [PC], 'Quadril nivelado: não gire ao estender a perna.', [
    'Em quatro apoios, coluna neutra.',
    'Estenda o braço direito e a perna esquerda ao mesmo tempo.',
    'Volte e alterne os lados.',
  ]), B, ['lower_back', 'abs'], ['glutes']),
  x(c('k2e', 'K2E (joelho no cotovelo)', ['core'], [BARRA], 'Suba controlando, sem balançar o corpo.', [
    'Pendurado na barra.',
    'Eleve os joelhos até tocarem os cotovelos.',
    'Desça com controle.',
  ]), I, ['abs'], ['obliques', 'lats']),
  x(c('l_sit_grupado', 'L-sit grupado (Tuck L-sit)', ['core', 'triceps'], [PARALELAS], 'Ombros para baixo e braços travados.', [
    'Apoie-se nas paralelas (ou no chão) com os braços estendidos.',
    'Tire os pés do chão com os joelhos junto ao peito.',
    'Segure a posição.',
  ], true), I, ['abs'], ['triceps', 'quads']),
  x(c('l_sit_paralelas', 'L-sit', ['core', 'triceps'], [PARALELAS], 'Pernas estendidas e paralelas ao chão.', [
    'Apoie-se nas paralelas (ou suspenso na barra) com os braços estendidos.',
    'Eleve as pernas estendidas até formarem um L com o tronco.',
    'Segure a posição.',
  ], true), A, ['abs'], ['quads', 'triceps']),
  x(c('l_sit_kick', 'L-sit kick', ['core'], [PARALELAS], 'Estenda as pernas no ar e recolha sem tocar o chão.', [
    'Na posição de L-sit grupado.',
    'Chute as pernas à frente até estendê-las e recolha.',
    'Versão negativa: desça as pernas estendidas devagar.',
  ]), I, ['abs'], ['quads']),
  x(c('l_sit_tesoura', 'L-sit tesoura', ['core'], [PARALELAS], 'Alterne as pernas mantendo o L.', [
    'Na posição de L-sit.',
    'Cruze e descruze as pernas alternadamente, como uma tesoura.',
  ]), A, ['abs'], ['quads', 'obliques']),
  x(c('dragon_flag', 'Dragon flag (negativa)', ['core'], [BANCO], 'Corpo reto dos ombros aos pés durante a descida.', [
    'Deite num banco segurando atrás da cabeça.',
    'Eleve o corpo até apoiar só os ombros.',
    'Desça bem devagar mantendo o corpo reto (com uma perna, para facilitar).',
  ]), A, ['abs'], ['lats', 'obliques']),

  // ----------------------------------------------------------------- pernas
  x(c('agachamento_sumo', 'Agachamento sumô', ['legs'], [PC], 'Pés bem afastados e joelhos apontando para os dedos.', [
    'Pés mais afastados que os ombros, pontas para fora.',
    'Agache mantendo o tronco ereto.',
    'Suba contraindo os glúteos.',
  ]), B, ['quads', 'adductors'], ['glutes']),
  x(c('agachamento_abre_fecha', 'Agachamento abre e fecha', ['legs', 'plyo'], [PC], 'Aterrisse já descendo para o próximo agachamento.', [
    'Agache com os pés juntos.',
    'Salte abrindo os pés e agache de novo.',
    'Salte fechando e repita.',
  ]), I, ['quads', 'glutes'], ['adductors', 'calves']),
  x(c('afundo_estatico', 'Afundo (agachamento afundo)', ['legs'], [PC], 'Joelho de trás desce em direção ao chão; tronco ereto.', [
    'Dê um passo à frente.',
    'Desça até os dois joelhos ficarem a 90°.',
    'Suba e complete as repetições de cada lado.',
  ]), B, ['quads', 'glutes'], ['hamstrings']),
  x(c('subida_no_banco', 'Subida no banco', ['legs'], [BANCO], 'Empurre pelo calcanhar da perna de cima.', [
    'Apoie um pé inteiro no banco.',
    'Suba estendendo essa perna, sem impulsionar com a de baixo.',
    'Desça com controle e repita.',
  ]), B, ['quads', 'glutes'], ['hamstrings']),
  x(c('stiff_unilateral', 'Stiff unilateral (peso corporal)', ['legs'], [PC], 'Quadril nivelado e coluna neutra.', [
    'Em pé numa perna, joelho levemente flexionado.',
    'Incline o tronco à frente levando a outra perna para trás.',
    'Volte contraindo glúteo e posterior.',
  ]), B, ['hamstrings', 'glutes'], ['lower_back']),
  x(c('squat_walk_lateral', 'Caminhada lateral agachado', ['legs'], [PC], 'Fique baixo durante todos os passos.', [
    'Desça a um meio agachamento.',
    'Dê passos para o lado sem subir.',
    'Volte na direção oposta.',
  ]), B, ['glutes', 'quads'], ['adductors']),
  x(c('rolling_squat', 'Rolling squat', ['legs', 'mobility'], [PC], 'Use o rolamento para voltar e emende a subida.', [
    'Agache e role para trás sobre as costas.',
    'Role à frente e use o impulso para voltar ao agachamento.',
    'Fique em pé (ou salte) e repita.',
  ]), I, ['quads', 'glutes'], ['abs']),
  x(c('pistol_squat_banco', 'Pistol squat com banco', ['legs'], [BANCO], 'Sente devagar no banco e suba sem impulso.', [
    'Em pé numa perna, de costas para um banco na altura do joelho.',
    'Desça com a outra perna estendida à frente até sentar.',
    'Suba empurrando pela perna de apoio.',
  ]), I, ['quads', 'glutes'], ['hamstrings', 'abs']),
  x(c('pistol_squat_livre', 'Pistol squat', ['legs'], [PC], 'Braços à frente ajudam no equilíbrio.', [
    'Em pé numa perna, a outra estendida à frente.',
    'Agache até o fundo mantendo o calcanhar no chão.',
    'Suba sem apoiar a outra perna. Use ajuda (apoio ou rolamento) se precisar.',
  ]), A, ['quads', 'glutes'], ['hamstrings', 'abs']),
  x(c('duck_walk', 'Duck walk (marcha do pato)', ['legs'], [PC], 'Fique no fundo do agachamento durante a caminhada.', [
    'Agache totalmente.',
    'Caminhe à frente sem subir o quadril.',
  ]), I, ['quads'], ['glutes', 'calves']),
  x(c('salto_ajoelhado', 'Salto ajoelhado', ['plyo', 'legs'], [PC], 'Lance os braços e o quadril para chegar em pé.', [
    'Ajoelhe com os pés em ponta.',
    'Balance os braços e salte do chão para a posição de agachamento.',
    'Fique em pé e volte a ajoelhar.',
  ]), I, ['quads', 'glutes'], ['hamstrings']),
  x(c('cadeirinha_isometrica', 'Cadeirinha isométrica', ['legs'], [PAREDE], 'Joelhos a 90°; versão unilateral para dificultar.', [
    'Apoie as costas na parede e desça até as coxas ficarem paralelas ao chão.',
    'Segure a posição (com uma perna só na versão unilateral).',
  ], true), B, ['quads'], ['glutes']),
  x(c('ponte_completa', 'Ponte (back bridge)', ['mobility', 'back'], [PC], 'Empurre o peito em direção às mãos.', [
    'Deite de costas com mãos ao lado da cabeça e pés no chão.',
    'Empurre o chão elevando quadril e costas.',
    'Estenda os braços o máximo possível e segure (use apoio para facilitar).',
  ], true), I, ['lower_back', 'front_delts'], ['glutes', 'triceps']),
];
