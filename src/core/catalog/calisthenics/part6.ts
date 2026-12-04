import { BANCO, BARRA, BASTAO, c, CADEIRA, CaliPt, COLCHONETE, CONES, CORDA, FAIXA, PARCEIRO, PC } from './types';

/** Mobilidade, alongamentos e drills de corrida da free-exercise-db (parte 2/2). */
export const PART6: CaliPt[] = [
  c('one_handed_hang', 'Suspensão com uma mão (pés apoiados)', ['mobility', 'back'], [BARRA], 'Deixe o peso pender do braço mantendo os pés no chão.', [
    'Segure a barra com uma mão em pegada pronada, pés no chão ou num degrau.',
    'Solte o peso do corpo na mão da barra, alongando o dorsal.',
    'Segure 10–20 s e troque de lado.',
  ], true),
  c('one_knee_to_chest', 'Um joelho ao peito', ['mobility', 'back', 'legs'], [COLCHONETE], 'Segure por baixo do joelho para proteger a patela.', [
    'Deitado, estenda uma perna e puxe o outro joelho ao peito.',
    'Puxe o joelho suavemente em direção ao nariz.',
    'Segure e troque de lado.',
  ], true),
  c('overhead_lat', 'Alongamento de dorsal acima da cabeça com parceiro', ['mobility', 'back'], [PARCEIRO], 'Contraia contra o parceiro 10 s e relaxe para ganhar amplitude.', [
    'Sentado, eleve um braço e flexione o cotovelo levando a mão às costas.',
    'O parceiro segura o tríceps e o punho.',
    'Tente puxar o braço para baixo contra a resistência e relaxe.',
  ], true),
  c('overhead_stretch', 'Alongamento acima da cabeça', ['mobility', 'core'], [PC], 'Ombros baixos e cóccix para baixo para alongar o tronco todo.', [
    'Em pé, entrelace os dedos com as palmas para o teto.',
    'Estenda os braços para cima mantendo os ombros baixos.',
    'Alongue os dois lados do tronco e segure.',
  ], true),
  c('overhead_triceps', 'Alongamento de tríceps com parceiro', ['mobility', 'triceps'], [PARCEIRO], 'Contraia 10 s contra o parceiro e relaxe.', [
    'Sentado, eleve um braço e flexione o cotovelo levando a mão às costas.',
    'O parceiro segura cotovelo e punho.',
    'Tente estender o braço contra a resistência e relaxe para ganhar amplitude.',
  ], true),
  c('peroneals_stretch', 'Alongamento de fibulares com faixa', ['mobility', 'calves'], [FAIXA], 'Puxe a parte interna do pé em sua direção.', [
    'Sentado, passe a faixa em volta de um pé com a perna estendida.',
    'Com o calcanhar fora do chão, puxe a faixa invertendo o pé.',
    'Segure 10–20 s e troque de lado.',
  ], true),
  c('posterior_tibialis_stretch', 'Alongamento de tibial posterior com faixa', ['mobility', 'calves'], [FAIXA], 'Puxe a parte externa do pé em sua direção.', [
    'Sentado, passe a faixa em volta de um pé com a perna estendida.',
    'Com o calcanhar fora do chão, puxe a faixa evertendo o pé.',
    'Segure 10–20 s e troque de lado.',
  ], true),
  c('prone_manual_hamstring', 'Flexão de joelho manual com parceiro', ['legs'], [PARCEIRO], 'O parceiro aumenta a resistência de forma progressiva.', [
    'Deite de bruços com as pernas estendidas; o parceiro põe a mão no seu calcanhar.',
    'Flexione o joelho trazendo o pé em direção ao glúteo contra a resistência.',
    'Volte devagar e repita.',
  ]),
  c('quad_stretch', 'Alongamento de quadríceps deitado com faixa', ['mobility', 'legs'], [FAIXA], 'Estenda o quadril enquanto puxa o pé ao glúteo.', [
    'Deite de lado com a faixa em volta do pé de cima.',
    'Flexione o joelho e estenda o quadril puxando o pé em direção ao glúteo.',
    'Segure 10–20 s e troque de lado.',
  ], true),
  c('rope_jumping', 'Pular corda', ['cardio', 'calves'], [CORDA], 'Ritmo constante, saltos baixos na ponta dos pés.', [
    'Segure uma ponta da corda em cada mão, corda atrás dos pés.',
    'Gire a corda por cima da cabeça.',
    'Salte quando ela chegar ao chão e mantenha um ritmo que você sustente.',
  ]),
  c('round_the_world_shoulder_stretch', 'Volta ao mundo com bastão', ['mobility', 'shoulders'], [BASTAO], 'Não force: pegada mais aberta deixa o movimento mais fácil.', [
    'Em pé, segure o bastão atrás do quadril com pegada aberta.',
    'Eleve os braços devagar por trás da cabeça.',
    'Leve o bastão até a frente e volte pelo mesmo caminho.',
  ]),
  c('runners_stretch', 'Alongamento do corredor', ['mobility', 'legs'], [COLCHONETE], 'Calcanhar da frente no chão; recue a perna de trás se ele subir.', [
    'Em pé, leve uma perna atrás e desça o tronco até o chão.',
    'Apoie as mãos dos dois lados do pé da frente.',
    'Segure sentindo alongar posterior da perna da frente e quadril de trás.',
  ], true),
  c('seated_biceps', 'Alongamento de bíceps sentado com parceiro', ['mobility', 'biceps'], [PARCEIRO], 'Braços estendidos para trás, palmas viradas uma para a outra.', [
    'Sente-se com os joelhos flexionados e estenda os braços para trás.',
    'O parceiro segura seus punhos.',
    'Tente flexionar os cotovelos 10 s contra a resistência e relaxe.',
  ], true),
  c('seated_calf_stretch', 'Alongamento de panturrilha sentado', ['mobility', 'calves'], [FAIXA], 'Use a mão se alcançar o pé, ou uma faixa/toalha.', [
    'Sentado, flexione um joelho e estenda a outra perna.',
    'Puxe os dedos do pé estendido em sua direção.',
    'Segure 10–20 s e troque de perna.',
  ], true),
  c('seated_floor_hamstring_stretch', 'Alongamento de posterior sentado no chão', ['mobility', 'legs'], [COLCHONETE], 'Incline a partir do quadril, não arredondando as costas.', [
    'Sente com a perna direita estendida e o pé esquerdo na parte interna da coxa direita.',
    'Incline o tronco à frente buscando o tornozelo.',
    'Segure 15 s e troque de lado.',
  ], true),
  c('seated_front_deltoid', 'Alongamento de deltoide anterior com parceiro', ['mobility', 'shoulders'], [PARCEIRO], 'Braços estendidos para os lados, palmas para baixo.', [
    'Sentado, estenda os braços para os lados.',
    'Leve-os para trás o máximo possível; o parceiro segura os punhos.',
    'Tente trazer os braços à frente 10 s contra a resistência e relaxe.',
  ], true),
  c('seated_glute', 'Alongamento de glúteo sentado com parceiro', ['mobility', 'legs'], [PARCEIRO], 'Incline à frente mantendo as costas retas.', [
    'Sentado, cruze um tornozelo sobre o joelho oposto.',
    'Incline o tronco à frente; o parceiro apoia seus ombros.',
    'Empurre o tronco para trás 10 s contra a resistência e relaxe.',
  ], true),
  c('seated_hamstring', 'Alongamento de posterior sentado com parceiro', ['mobility', 'legs'], [PARCEIRO], 'Pernas estendidas durante todo o alongamento.', [
    'Sentado com as pernas estendidas, incline o tronco à frente.',
    'O parceiro apoia as mãos nos seus ombros.',
    'Empurre o tronco para trás 10 s contra a resistência e relaxe para ir mais longe.',
  ], true),
  c('seated_hamstring_and_calf_stretch', 'Alongamento de posterior e panturrilha com faixa', ['mobility', 'legs', 'calves'], [FAIXA], 'Incline levemente o tronco enquanto puxa a ponta do pé.', [
    'Sente com as pernas estendidas e a faixa em volta de um pé.',
    'Puxe a faixa trazendo os dedos do pé para trás.',
    'Segure 10–20 s e troque de perna.',
  ], true),
  c('seated_overhead_stretch', 'Alongamento lateral sentado', ['mobility', 'core'], [COLCHONETE], 'Eleve o cotovelo para o teto ao inclinar.', [
    'Sente com as solas dos pés juntas à frente do quadril.',
    'Uma mão no chão ao lado e a outra atrás da cabeça.',
    'Incline o tronco para o lado da mão apoiada, segure e troque.',
  ], true),
  c('shoulder_circles', 'Círculos com os ombros', ['mobility', 'shoulders'], [PC], 'Ombros relaxados; pode alternar ou fazer os dois juntos.', [
    'Braços soltos ao lado do corpo.',
    'Role os ombros para frente, para cima, para trás e para baixo.',
    'Inverta o sentido.',
  ]),
  c('shoulder_raise', 'Elevação de ombros', ['mobility', 'shoulders'], [PC], 'Suba em direção às orelhas e desça relaxando.', [
    'Braços relaxados ao lado do corpo.',
    'Eleve os ombros em direção às orelhas.',
    'Desça devagar e repita.',
  ]),
  c('shoulder_stretch', 'Alongamento de ombro cruzado', ['mobility', 'shoulders'], [PC], 'Braço estendido e ombro baixo durante o alongamento.', [
    'Leve um braço estendido à frente do corpo, cruzando para o outro lado.',
    'Segure-o com a outra mão perto do cotovelo.',
    'Segure e troque de lado.',
  ], true),
  c('side_lying_floor_stretch', 'Alongamento lateral deitado', ['mobility', 'back', 'core'], [COLCHONETE], 'Use o abdômen para manter o tronco de lado.', [
    'Deite sobre o lado esquerdo com o joelho esquerdo flexionado à frente.',
    'Estenda a perna direita com o pé atrás da esquerda e o braço direito acima da cabeça.',
    'Alongue a lateral do corpo e segure. Troque de lado.',
  ], true),
  c('side_hop_sprint', 'Saltos laterais + sprint', ['plyo', 'cardio', 'legs'], [CONES], 'Rebote rápido no chão e saia em velocidade máxima.', [
    'Fique ao lado de um cone ou barreira.',
    'Salte lateralmente por cima e volte, o mais rápido possível, pelas repetições pedidas.',
    'Termine com um sprint curto à frente.',
  ]),
  c('side_lying_groin_stretch', 'Alongamento de virilha deitado de lado', ['mobility', 'legs'], [COLCHONETE], 'Segurar pelo joelho é mais fácil; pelo pé, mais difícil.', [
    'Deite de lado com o joelho de baixo flexionado à frente.',
    'Eleve a perna de cima e segure-a pela parte de trás do joelho ou pelo pé.',
    'Puxe o joelho em direção ao ombro e segure. Troque de lado.',
  ], true),
  c('side_neck_stretch', 'Alongamento lateral de pescoço', ['mobility', 'back'], [PC], 'Puxe com a mão de forma muito suave.', [
    'Ombros relaxados.',
    'Incline a cabeça em direção ao ombro.',
    'Ajude com um leve puxão da mão na lateral da cabeça e segure. Troque de lado.',
  ], true),
  c('side_wrist_pull', 'Puxada lateral pelo punho', ['mobility', 'shoulders', 'back'], [PC], 'Suba o braço até a altura do ombro alongando a lateral.', [
    'Em pé, cruze o braço esquerdo na frente do corpo e segure o punho com a mão direita.',
    'Comece com o braço dobrado, estenda e puxe até a altura do ombro.',
    'Segure e troque de lado.',
  ], true),
  c('single_cone_sprint_drill', 'Drill de pés rápidos em volta do cone', ['plyo', 'cardio', 'legs'], [CONES], 'Joelhos altos e pés muito rápidos, bloqueando com os braços.', [
    'Fique ao lado de um cone, um braço à frente e outro atrás.',
    'Bata os pés o mais rápido possível circulando o cone.',
    'Mantenha os joelhos altos e o ritmo intenso até completar as voltas.',
  ]),
  c('sit_squats', 'Agachamento parcial rápido', ['mobility', 'legs'], [PC], 'Desça só até acima da paralela e inverta rápido.', [
    'Em pé, pés na largura dos ombros.',
    'Flexione joelhos e quadril sentando para trás, parando acima da paralela.',
    'Inverta rapidamente e volte à posição inicial.',
  ]),
  c('spinal_stretch', 'Alongamento de coluna na cadeira', ['mobility', 'back'], [CADEIRA], 'Coluna reta e queixo baixo durante as rotações.', [
    'Sentado, pés no chão, dedos entrelaçados atrás da cabeça.',
    'Gire o tronco para um lado o máximo possível, 3 vezes.',
    'Incline à frente e gire buscando o joelho oposto. Repita do outro lado.',
  ]),
  c('standing_biceps_stretch', 'Alongamento de bíceps em pé', ['mobility', 'biceps', 'chest'], [PC], 'Braços estendidos; suba até sentir alongar o bíceps.', [
    'Entrelace as mãos atrás das costas com as palmas juntas.',
    'Estenda os braços e gire para que as palmas fiquem para baixo.',
    'Eleve os braços e segure.',
  ], true),
  c('standing_elevated_quad_stretch', 'Alongamento de quadríceps com pé no banco', ['mobility', 'legs'], [BANCO], 'Joelho de apoio levemente flexionado e quadril encaixado.', [
    'De costas para um banco, a cerca de 70 cm dele.',
    'Apoie o peito do pé de uma perna sobre o banco atrás.',
    'Encaixe o quadril à frente até alongar a coxa e segure. Troque de perna.',
  ], true),
  c('standing_gastrocnemius_calf_stretch', 'Alongamento de gastrocnêmio em pé', ['mobility', 'calves'], [BANCO], 'Costas retas e joelho da perna alongada estendido.', [
    'Apoie o calcanhar direito num degrau com o joelho estendido.',
    'Incline à frente e segure a ponta do pé direito.',
    'Apoie o peso na perna esquerda levemente flexionada e segure. Troque de lado.',
  ], true),
  c('standing_hamstring_and_calf_stretch', 'Alongamento de posterior e panturrilha em pé', ['mobility', 'legs', 'calves'], [FAIXA], 'Joelho da frente estendido; puxe a ponta do pé com a faixa.', [
    'Com a faixa num pé, leve esse pé à frente.',
    'Flexione a perna de trás mantendo a da frente estendida e com os dedos para cima.',
    'Incline à frente puxando a faixa e segure. Troque de perna.',
  ], true),
  c('standing_hip_circles', 'Círculos de quadril em pé', ['mobility', 'legs'], [PC], 'Movimento lento, abrindo o quadril o máximo possível.', [
    'Em pé numa perna, apoiado em algo firme.',
    'Eleve o outro joelho a 90°.',
    'Faça grandes círculos com o joelho e depois inverta. Troque de perna.',
  ]),
  c('standing_hip_flexors', 'Alongamento de flexor do quadril em pé', ['mobility', 'legs'], [PC], 'Empurre o quadril de trás à frente com a coluna vertical.', [
    'Em pé, pé esquerdo um pouco à frente do direito.',
    'Flexione os dois joelhos e tire o calcanhar de trás do chão.',
    'Empurre o quadril direito à frente e segure. Troque de lado.',
  ], true),
  c('standing_lateral_stretch', 'Alongamento lateral em pé', ['mobility', 'core'], [PC], 'Mão no quadril para proteger a coluna ao inclinar.', [
    'Pés um pouco mais afastados que o quadril, joelhos levemente flexionados.',
    'Mão direita no quadril e mão esquerda atrás da cabeça.',
    'Incline o tronco para a direita, segure e troque de lado.',
  ], true),
  c('standing_pelvic_tilt', 'Báscula pélvica em pé', ['mobility', 'core', 'back'], [PC], 'Joelhos macios; leve o cóccix para frente e segure.', [
    'Pés na largura do quadril, joelhos levemente flexionados.',
    'Movimente a pelve para frente e para trás algumas vezes.',
    'Segure com o cóccix projetado à frente.',
  ], true),
  c('standing_soleus_and_achilles_stretch', 'Alongamento de sóleo e tendão de Aquiles', ['mobility', 'calves'], [PC], 'Calcanhar de trás no chão com os dois joelhos flexionados.', [
    'Pés na largura do quadril, um um pouco à frente do outro.',
    'Flexione os dois joelhos mantendo o calcanhar de trás no chão.',
    'Segure e troque de lado.',
  ], true),
  c('standing_toe_touches', 'Tocar os pés em pé', ['mobility', 'legs'], [PC], 'Deixe o tronco pender relaxado, sem dar trancos.', [
    'Em pé, com espaço à frente e atrás.',
    'Flexione o tronco com as pernas estendidas e deixe os braços penderem.',
    'Segure 10–20 s.',
  ], true),
  c('stomach_vacuum', 'Vácuo abdominal', ['core'], [PC], 'Expire tudo e puxe o umbigo em direção à coluna.', [
    'Em pé, pés na largura dos ombros e mãos no quadril.',
    'Inspire profundamente e expire todo o ar.',
    'Puxe o abdômen para dentro o máximo possível e segure 20 s.',
  ], true),
  c('the_straddle', 'Abertura sentada (Straddle)', ['mobility', 'legs'], [COLCHONETE], 'Pernas em V e tronco inclinando a partir do quadril.', [
    'Sente ereto com as pernas abertas em V.',
    'Apoie as mãos no chão à frente.',
    'Incline o tronco o máximo possível e segure 10–20 s.',
  ], true),
  c('toe_touchers', 'Abdominal tocando os pés', ['core'], [COLCHONETE], 'Pernas estendidas e unidas apontando para o teto.', [
    'Deite de costas com as pernas unidas.',
    'Eleve as pernas até ficarem perpendiculares ao chão.',
    'Suba o tronco tentando tocar os pés com as mãos e volte devagar.',
  ]),
  c('tricep_side_stretch', 'Alongamento de tríceps cruzado', ['mobility', 'triceps'], [PC], 'Puxe pelo cotovelo até sentir alongar o tríceps.', [
    'Leve o braço direito cruzando o corpo por cima do ombro esquerdo.',
    'Segure o cotovelo com a mão esquerda e puxe.',
    'Segure e troque de lado.',
  ], true),
  c('triceps_stretch', 'Alongamento de tríceps acima da cabeça', ['mobility', 'triceps'], [PC], 'Puxe o cotovelo suavemente atrás da cabeça.', [
    'Leve uma mão atrás da cabeça.',
    'Segure o cotovelo com a outra mão e puxe suavemente.',
    'Segure 10–20 s e troque de lado.',
  ], true),
  c('upper_back_leg_grab', 'Abraço nas pernas (alongamento de costas)', ['mobility', 'back', 'legs'], [COLCHONETE], 'Joelhos juntos e pernas estendidas.', [
    'Sentado, incline à frente abraçando as coxas por baixo.',
    'Leve o peito em direção aos joelhos.',
    'Afaste as costas dos joelhos para alongar o meio das costas e segure.',
  ], true),
  c('upper_back_stretch', 'Alongamento de parte alta das costas', ['mobility', 'back'], [PC], 'Arredonde os ombros enquanto empurra as mãos à frente.', [
    'Entrelace os dedos com os polegares para baixo.',
    'Arredonde os ombros e estenda as mãos à frente.',
    'Segure sentindo alongar entre as escápulas.',
  ], true),
  c('upward_stretch', 'Alongamento para cima', ['mobility', 'shoulders'], [PC], 'Costas retas enquanto leva as mãos para cima e para trás.', [
    'Estenda as duas mãos acima da cabeça com as palmas juntas.',
    'Empurre as mãos para cima e levemente para trás.',
    'Segure mantendo as costas retas.',
  ], true),
  c('windmills', 'Moinho deitado', ['mobility', 'core', 'legs'], [COLCHONETE], 'Braços abertos e ombros colados no chão.', [
    'Deite de costas com os braços abertos e as pernas estendidas.',
    'Eleve uma perna e cruze-a rápido sobre o corpo tentando tocar perto da mão oposta.',
    'Volte e alterne os lados.',
  ]),
  c('wrist_circles', 'Círculos com os punhos', ['mobility', 'biceps'], [PC], 'Tronco e braços parados: só os punhos giram.', [
    'Em pé, braços abertos na altura dos ombros.',
    'Faça círculos com os punhos.',
    'Inverta o sentido.',
  ]),
];
