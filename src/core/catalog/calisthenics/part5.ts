import { BANCO, BASTAO, c, CADEIRA, CaliPt, COLCHONETE, FAIXA, PARCEIRO, PAREDE, PC } from './types';

/** Mobilidade, alongamentos e drills de corrida da free-exercise-db (parte 1/2). */
export const PART5: CaliPt[] = [
  c('90_90_hamstring', 'Alongamento de posterior 90/90', ['mobility', 'legs'], [COLCHONETE], 'Estenda o joelho devagar e só até sentir alongar, sem dor.', [
    'Deite de costas com uma perna estendida no chão.',
    'Flexione quadril e joelho da outra perna a 90°, segurando atrás da coxa se precisar.',
    'Estenda o joelho levando o pé para o teto, pause e volte ao 90°.',
  ]),
  c('adductor_groin', 'Alongamento de adutores com parceiro', ['mobility', 'legs'], [PARCEIRO], 'Contraia 10 s contra a resistência e depois relaxe para ganhar amplitude.', [
    'Deite de costas com as pernas elevadas; o parceiro segura seus tornozelos.',
    'Abra as pernas o máximo que conseguir.',
    'Tente fechar as pernas por 10 s enquanto o parceiro impede o movimento.',
    'Relaxe e deixe o parceiro abrir um pouco mais as pernas.',
  ], true),
  c('all_fours_quad_stretch', 'Alongamento de quadríceps em quatro apoios', ['mobility', 'legs'], [COLCHONETE], 'Empurre o quadril à frente para alongar também o flexor do quadril.', [
    'Fique em quatro apoios e erga uma perna do chão.',
    'Segure o pé ou o tornozelo com a mão do mesmo lado, joelho bem flexionado.',
    'Estenda o quadril até sentir alongar a frente da coxa e segure.',
  ], true),
  c('ankle_circles', 'Círculos com o tornozelo', ['mobility', 'calves'], [PC], 'Desenhe um círculo grande com o dedão; cada volta conta uma repetição.', [
    'Apoie-se em algo firme e tire um pé alguns centímetros do chão.',
    'Faça círculos amplos com o tornozelo, como se desenhasse com o dedão.',
    'Inverta o sentido e depois troque de pé.',
  ]),
  c('ankle_on_the_knee', 'Alongamento de glúteo (tornozelo no joelho)', ['mobility', 'legs'], [COLCHONETE], 'Pescoço e ombros relaxados no chão durante todo o alongamento.', [
    'Deitado de costas, joelhos flexionados e pés no chão.',
    'Apoie o tornozelo de uma perna sobre o joelho oposto.',
    'Segure a coxa de baixo e puxe as duas pernas em direção ao peito por 10–20 s.',
  ], true),
  c('behind_head_chest_stretch', 'Alongamento de peito com mãos atrás da cabeça', ['mobility', 'chest'], [PARCEIRO], 'Faça a força contra o parceiro sem mover os cotovelos de fato.', [
    'Sente-se ereto com o parceiro atrás e as mãos atrás da cabeça.',
    'Leve os cotovelos para trás o máximo possível; o parceiro os segura.',
    'Tente puxar os cotovelos à frente por 10 s contra a resistência, relaxe e deixe o parceiro abrir mais.',
  ], true),
  c('bench_sprint', 'Sprint alternado no banco', ['plyo', 'cardio', 'legs'], [BANCO], 'Troque os pés rápido, empurrando pela perna de cima.', [
    'Em pé, com um pé apoiado sobre o banco ou caixa, calcanhar perto da borda.',
    'Empurre com a perna de cima estendendo quadril e joelho.',
    'No ar, troque os pés: aterrisse com o outro pé em cima do banco e continue alternando.',
  ]),
  c('calf_stretch_elbows_against_wall', 'Alongamento de panturrilha com antebraços na parede', ['mobility', 'calves'], [PAREDE], 'Calcanhares no chão; afaste-se da parede para intensificar.', [
    'De frente para a parede, a uns 60 cm dela.',
    'Incline o corpo apoiando o peso nos antebraços na parede.',
    'Mantenha os calcanhares no chão e segure 10–20 s.',
  ], true),
  c('calf_stretch_hands_against_wall', 'Alongamento de panturrilha com mãos na parede', ['mobility', 'calves'], [PAREDE], 'Calcanhar, quadril e cabeça em linha reta.', [
    'De frente para a parede, um pé à frente do outro.',
    'Incline-se apoiando as mãos na parede.',
    'Mantenha o calcanhar de trás no chão por 10–20 s e troque de perna.',
  ], true),
  c('cat_stretch', 'Alongamento do gato', ['mobility', 'back'], [COLCHONETE], 'Arredonde a coluna inteira, do quadril ao pescoço.', [
    'Fique em quatro apoios.',
    'Puxe o umbigo para dentro e arredonde lombar, costas e pescoço, deixando a cabeça cair.',
    'Segure 15 s e volte à posição neutra.',
  ], true),
  c('chair_leg_extended_stretch', 'Alongamento de perna estendida na cadeira', ['mobility', 'legs'], [CADEIRA], 'Mantenha o tronco ereto e o pé em dorsiflexão.', [
    'Sente-se ereto segurando as laterais do assento.',
    'Estenda o joelho de uma perna puxando a ponta do pé para você.',
    'Leve a perna para fora o máximo possível, volte ao centro e desça. Troque de perna.',
  ]),
  c('chair_lower_back_stretch', 'Alongamento lateral na cadeira', ['mobility', 'back'], [CADEIRA], 'Incline de lado, sem girar o tronco para frente.', [
    'Sente-se ereto na cadeira.',
    'Incline o tronco para um lado com o braço por cima da cabeça, segurando a cadeira com a outra mão.',
    'Segure 10 s e repita para o outro lado.',
  ], true),
  c('chair_upper_body_stretch', 'Alongamento de ombros na cadeira', ['mobility', 'shoulders'], [CADEIRA], 'Braços estendidos e costas retas durante todo o alongamento.', [
    'Sente-se na ponta da cadeira segurando o encosto atrás de você.',
    'Estenda os braços e puxe o tronco à frente até sentir alongar ombros e peito.',
    'Segure 20–30 s.',
  ], true),
  c('chest_and_front_of_shoulder_stretch', 'Alongamento de peito e ombro com bastão', ['mobility', 'chest', 'shoulders'], [BASTAO], 'Suba o bastão devagar e pare antes de sentir dor no ombro.', [
    'Em pé, segure o bastão à frente com pegada um pouco mais aberta que os ombros, palmas para baixo.',
    'Leve o bastão por cima e para trás da cabeça com cuidado.',
    'Segure onde sentir alongar o peito e a frente dos ombros.',
  ], true),
  c('childs_pose', 'Postura da criança', ['mobility', 'back'], [COLCHONETE], 'Solte o peso dos glúteos sobre os calcanhares e respire fundo.', [
    'Em quatro apoios, caminhe com as mãos à frente.',
    'Sente os glúteos sobre os calcanhares, deixando os braços deslizarem no chão.',
    'Relaxe a coluna inteira e segure 20–30 s.',
  ], true),
  c('chin_to_chest_stretch', 'Alongamento de pescoço (queixo ao peito)', ['mobility', 'back'], [PC], 'Puxe a cabeça com suavidade, sem tranco.', [
    'Sentado, entrelace os dedos atrás da cabeça com os cotovelos à frente.',
    'Puxe a cabeça devagar levando o queixo ao peito.',
    'Segure 20–30 s.',
  ], true),
  c('close_grip_push_up_off_of_a_dumbbell', 'Flexão fechada sobre halter', ['chest', 'triceps'], ['Halter (apoio)'], 'Cotovelos colados ao corpo para enfatizar o tríceps.', [
    'Em posição de flexão, apoie as duas mãos sobre um halter em pé.',
    'Com o tronco rígido, desça flexionando os cotovelos rente ao corpo.',
    'Empurre de volta até estender os braços.',
  ]),
  c('dancers_stretch', 'Torção sentada (alongamento do dançarino)', ['mobility', 'back'], [COLCHONETE], 'Gire a partir do tronco, mantendo o quadril no chão.', [
    'Sentado, cruze a perna direita flexionada sobre a esquerda estendida.',
    'Apoie o braço esquerdo na perna direita e a mão direita no chão atrás.',
    'Gire o tronco para a direita e segure 10–20 s. Troque de lado.',
  ], true),
  c('dynamic_back_stretch', 'Alongamento dinâmico de costas', ['mobility', 'back'], [PC], 'Aumente a amplitude a cada balanço, sem dobrar os cotovelos.', [
    'Em pé, pés na largura dos ombros.',
    'Com os braços estendidos, balance-os para cima à frente do corpo.',
    'Repita 5–10 vezes, aumentando a amplitude até passar da cabeça.',
  ]),
  c('dynamic_chest_stretch', 'Alongamento dinâmico de peito', ['mobility', 'chest'], [PC], 'Movimento rápido e controlado, como um aplauso exagerado.', [
    'Em pé, braços estendidos à frente com as mãos juntas.',
    'Leve os braços para trás o máximo possível, rapidamente.',
    'Volte à frente e repita 5–10 vezes.',
  ]),
  c('elbow_circles', 'Círculos com os cotovelos', ['mobility', 'shoulders'], [PC], 'Expire ao iniciar o círculo e inspire ao completá-lo.', [
    'Mãos nos ombros, cotovelos na altura dos ombros apontando para os lados.',
    'Faça círculos lentos e amplos com os cotovelos.',
    'Inverta o sentido.',
  ]),
  c('elbows_back', 'Cotovelos para trás', ['mobility', 'chest'], [PC], 'Abra o peito sem arquear a lombar.', [
    'Em pé, mãos na lombar com os dedos para baixo e cotovelos para fora.',
    'Puxe os cotovelos para trás tentando aproximá-los.',
    'Segure alguns segundos e relaxe.',
  ], true),
  c('groin_and_back_stretch', 'Alongamento de virilha e costas', ['mobility', 'legs', 'back'], [COLCHONETE], 'Leve os cotovelos por dentro das coxas devagar.', [
    'Sentado, joelhos flexionados e solas dos pés juntas, mãos atrás da cabeça.',
    'Enrole o tronco para baixo levando os cotovelos para dentro das coxas.',
    'Pause e volte à posição inicial.',
  ]),
  c('hamstring_stretch', 'Alongamento de posterior com faixa', ['mobility', 'legs'], [FAIXA], 'Mantenha a outra perna estendida e apoiada no chão.', [
    'Deite de costas com uma perna elevada a 90° e a faixa na sola do pé.',
    'Puxe a faixa para tensionar panturrilha e posterior da coxa.',
    'Segure 10–20 s e troque de perna.',
  ], true),
  c('hip_circles_prone', 'Círculos de quadril em quatro apoios', ['mobility', 'legs'], [COLCHONETE], 'Tronco firme: só o fêmur desenha o círculo.', [
    'Em quatro apoios, erga um joelho flexionado do chão.',
    'Faça um grande círculo com o joelho, girando o quadril.',
    'Repita e troque de perna.',
  ]),
  c('hug_knees_to_chest', 'Abraçar os joelhos no peito', ['mobility', 'back'], [COLCHONETE], 'Segure por baixo dos joelhos, não por cima.', [
    'Deite de costas e traga os dois joelhos ao peito.',
    'Abrace por baixo dos joelhos.',
    'Puxe devagar os joelhos em direção aos ombros e segure.',
  ], true),
  c('it_band_and_glute_stretch', 'Alongamento de trato iliotibial e glúteo', ['mobility', 'legs'], [FAIXA], 'Mantenha a perna estendida e o ombro oposto no chão.', [
    'Deitado, laço a faixa num pé e cruze essa perna estendida sobre o corpo.',
    'Com o pé fora do chão, puxe a faixa para levar a perna mais para o lado oposto.',
    'Segure 10–20 s e troque de lado.',
  ], true),
  c('intermediate_groin_stretch', 'Alongamento de virilha com faixa', ['mobility', 'legs'], [FAIXA], 'Leve a perna para o lado só até sentir tensão.', [
    'Deite de costas com a faixa num pé.',
    'Leve essa perna estendida o máximo possível para o lado.',
    'Puxe a faixa suavemente e segure 10–20 s. Troque de perna.',
  ], true),
  c('intermediate_hip_flexor_and_quad_stretch', 'Alongamento de flexor do quadril e quadríceps com faixa', ['mobility', 'legs'], [FAIXA], 'Joelho e quadril saem do chão: puxe devagar.', [
    'Deite de bruços com a faixa em volta de um pé.',
    'Flexione o joelho e estenda o quadril puxando a faixa com as duas mãos.',
    'Segure 10–20 s sentindo alongar a frente do quadril. Troque de perna.',
  ], true),
  c('iron_crosses_stretch', 'Cruz de ferro de bruços', ['mobility', 'legs', 'back'], [COLCHONETE], 'Mantenha os ombros e as palmas apoiados no chão.', [
    'Deite de bruços com os braços abertos e as palmas no chão.',
    'Flexione um joelho e leve essa perna por trás do corpo em direção à mão oposta.',
    'Volte e alterne os lados.',
  ]),
  c('isometric_neck_exercise_front_and_back', 'Isometria de pescoço (frente e trás)', ['back'], [PC], 'Empurre com força leve e progressiva, sem mover a cabeça.', [
    'Cabeça neutra, mãos na testa.',
    'Empurre a cabeça para frente contraindo o pescoço contra a resistência das mãos.',
    'Segure e repita com as mãos atrás da cabeça.',
  ], true),
  c('isometric_neck_exercise_sides', 'Isometria de pescoço (lados)', ['back'], [PC], 'Contraia sem deixar a cabeça inclinar.', [
    'Cabeça neutra, mão esquerda na lateral esquerda da cabeça.',
    'Empurre a cabeça para a esquerda contra a resistência da mão.',
    'Segure e repita do lado direito.',
  ], true),
  c('knee_across_the_body', 'Joelho cruzado sobre o corpo', ['mobility', 'back', 'legs'], [COLCHONETE], 'O joelho não precisa tocar o chão se você estiver encurtado.', [
    'Deitado com a perna direita estendida.',
    'Flexione a perna esquerda e cruze-a sobre o corpo, segurando o joelho em direção ao chão com a mão direita.',
    'Mantenha o braço esquerdo aberto e segure. Troque de lado.',
  ], true),
  c('knee_circles', 'Círculos com os joelhos', ['mobility', 'legs'], [PC], 'Movimento suave, respirando normalmente.', [
    'Em pé, pernas juntas e mãos na cintura ou nos joelhos.',
    'Faça círculos com os joelhos.',
    'Inverta o sentido.',
  ]),
  c('kneeling_forearm_stretch', 'Alongamento de antebraços ajoelhado', ['mobility', 'biceps'], [COLCHONETE], 'Mantenha as palmas totalmente apoiadas no chão.', [
    'Ajoelhado, apoie as palmas no chão com os dedos apontando para os joelhos.',
    'Incline o corpo para trás devagar até sentir alongar punhos e antebraços.',
    'Segure 20–30 s.',
  ], true),
  c('kneeling_hip_flexor', 'Alongamento de flexor do quadril ajoelhado', ['mobility', 'legs'], [COLCHONETE], 'Leve o peso à frente sem arquear a lombar.', [
    'Ajoelhe com o pé direito à frente no chão e a perna esquerda estendida atrás.',
    'Transfira o peso para frente até sentir alongar o quadril de trás.',
    'Segure 15 s e troque de lado.',
  ], true),
  c('leg_up_hamstring_stretch', 'Alongamento de posterior com perna elevada', ['mobility', 'legs'], [COLCHONETE], 'Se estiver encurtado, não precisa estender totalmente o joelho.', [
    'Deite de costas com um pé apoiado no chão para estabilizar a coluna.',
    'Eleve a outra perna e estenda o joelho com a sola do pé virada para o teto.',
    'Segure 10–20 s e troque de perna.',
  ], true),
  c('linear_3_part_start_technique', 'Técnica de largada em 3 apoios', ['plyo', 'cardio', 'legs'], [PC], 'Treine a aceleração máxima a partir da posição parada.', [
    'Comece com os pés na linha; leve o pé esquerdo com o dedo ao lado do tornozelo direito.',
    'Recue o pé direito alguns centímetros e flexione o tronco à frente.',
    'Exploda à frente acelerando nos primeiros passos.',
  ]),
  c('linear_acceleration_wall_drill', 'Drill de aceleração na parede', ['plyo', 'cardio', 'legs'], [PAREDE], 'Corpo a 45° e glúteos contraídos durante todo o drill.', [
    'Incline-se a ~45° contra a parede, pés juntos.',
    'Suba um joelho rápido, pause e empurre o pé direto para o chão.',
    'Troque de perna e repita, atacando o chão.',
  ]),
  c('looking_at_ceiling', 'Olhando para o teto (camelo)', ['mobility', 'legs', 'back'], [COLCHONETE], 'Empurre o quadril à frente antes de levar a cabeça para trás.', [
    'Ajoelhado, segure os calcanhares com as duas mãos.',
    'Leve o quadril para cima e à frente.',
    'Incline a cabeça para trás olhando o teto, arqueando as costas. Segure.',
  ], true),
  c('lower_back_curl', 'Extensão lombar de bruços', ['back', 'core'], [COLCHONETE], 'Não empurre com os braços: quem trabalha é a lombar.', [
    'Deite de bruços com os braços abertos.',
    'Usando a lombar, estenda a coluna tirando o peito do chão.',
    'Mantenha a cabeça erguida e volte devagar.',
  ]),
  c('lying_bent_leg_groin', 'Alongamento de virilha deitado com parceiro', ['mobility', 'legs'], [PARCEIRO], 'Contraia 10 s, relaxe e deixe o parceiro abrir mais.', [
    'Deite de costas com os joelhos flexionados e as solas dos pés juntas.',
    'O parceiro segura seus joelhos.',
    'Tente fechar os joelhos por 10 s contra a resistência e depois relaxe.',
  ], true),
  c('lying_crossover', 'Cruzamento de perna deitado com parceiro', ['mobility', 'legs'], [PARCEIRO], 'O parceiro mantém seu ombro no chão.', [
    'Deite de costas com as pernas estendidas.',
    'Cruze uma perna flexionada sobre o corpo tentando levar o joelho ao chão.',
    'O parceiro segura o ombro e controla a perna; segure e troque de lado.',
  ], true),
  c('lying_glute', 'Alongamento de glúteo deitado com parceiro', ['mobility', 'legs'], [PARCEIRO], 'Canela perpendicular ao corpo durante o alongamento.', [
    'Deite de costas e flexione o quadril de uma perna.',
    'Gire a perna para que o pé fique sobre o quadril oposto.',
    'O parceiro segura joelho e tornozelo; empurre contra ele 10 s e relaxe.',
  ], true),
  c('lying_hamstring', 'Alongamento de posterior deitado com parceiro', ['mobility', 'legs'], [PARCEIRO], 'Mantenha a perna de baixo estendida no chão.', [
    'Deite de costas e eleve uma perna; o parceiro segura o tornozelo.',
    'Empurre a perna contra o parceiro por 10 s.',
    'Relaxe e deixe o parceiro levar a perna um pouco além.',
  ], true),
  c('lying_prone_quadriceps', 'Alongamento de quadríceps de bruços com parceiro', ['mobility', 'legs'], [PARCEIRO], 'Mantenha o quadril apoiado no chão.', [
    'Deite de bruços e flexione um joelho levando o pé aos glúteos.',
    'O parceiro segura joelho e tornozelo.',
    'Tente estender a perna por 10 s contra a resistência e relaxe.',
  ], true),
  c('middle_back_stretch', 'Torção em pé para meio das costas', ['mobility', 'back'], [PC], 'Gire na cintura mantendo o quadril de frente.', [
    'Em pé, pés na largura dos ombros e mãos no quadril.',
    'Gire o tronco até sentir alongar e segure 10–15 s.',
    'Gire para o outro lado.',
  ], true),
  c('moving_claw_series', 'Série da garra (técnica de corrida)', ['plyo', 'cardio', 'legs'], [PC], 'Chute o calcanhar ao glúteo e ataque o chão no passo seguinte.', [
    'Corra devagar flexionando o joelho e levando o calcanhar ao glúteo.',
    'Recarregue a perna à frente e "puxe" o chão ao apoiar.',
    'Mantenha o pé em dorsiflexão durante o ciclo.',
  ]),
  c('on_your_back_quad_stretch', 'Alongamento de quadríceps deitado na borda do banco', ['mobility', 'legs'], [BANCO], 'Umbigo para dentro para não arquear a lombar.', [
    'Deite no banco e deixe uma perna e um braço pendendo para fora.',
    'Flexione o joelho e segure o peito do pé.',
    'Empurre o pé em direção ao glúteo e segure.',
  ], true),
  c('on_your_side_quad_stretch', 'Alongamento de quadríceps deitado de lado', ['mobility', 'legs'], [COLCHONETE], 'Empurre o quadril à frente para alongar também o flexor.', [
    'Deite sobre o lado direito com o joelho direito flexionado à frente.',
    'Flexione o joelho esquerdo para trás e segure o pé com a mão esquerda.',
    'Puxe o calcanhar ao glúteo e segure. Troque de lado.',
  ], true),
  c('one_arm_against_wall', 'Alongamento de dorsal na parede', ['mobility', 'back'], [PAREDE], 'Incline o corpo até sentir o dorsal alongar.', [
    'Em pé, apoie o braço flexionado na parede ou batente.',
    'Incline o tronco devagar em direção ao braço.',
    'Segure e troque de lado.',
  ], true),
  c('one_half_locust', 'Meio gafanhoto', ['mobility', 'legs', 'back'], [COLCHONETE], 'Eleve o pé e os ombros juntos, sem forçar o pescoço.', [
    'Deite de bruços com a mão esquerda sob o quadril esquerdo.',
    'Flexione o joelho direito e segure o pé com a mão direita.',
    'Eleve o pé e os ombros do chão ao mesmo tempo e segure. Troque de lado.',
  ], true),
];
