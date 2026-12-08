---
name: svg-fighter
description: Desenha e anima o lutador vetorial procedural em SVG (react-native-svg) para o player de artes marciais do app Treine, mantendo proporções anatômicas, biomecânica fluida e compatibilidade com strikePoses.ts e StrikeAnimation.tsx.
---

# Regras de Desenho Vetorial e Biomecânica (Treine)

Sempre que editar `strikePoses.ts`, `StrikeAnimation.tsx` ou criar novos golpes/guardas, siga estritamente estas diretrizes:

## 1. Sistema de Coordenadas e Proporções
- **Área de desenho:** `viewBox="0 0 200 200"`, com linha do chão fixa em `y = 186`.
- **Orientação base:** Lutador sempre voltado para a direita (guarda ortodoxa). A guarda canhota usa `scale(-1, 1)` centralizado no eixo X.
- **Sombra no chão:** Elipse semitransparente em `y = 186` que acompanha o centro de massa (`hip.x`) e reduz de raio quando o lutador salta ou chuta.

## 2. Anatomia Vetorial (Substituição de Boneco Palito)
- **Nunca use `<Line>` simples para tronco ou membros.**
- **Tronco:** Desenhe como `<Path>` ou `<Polygon>` trapezoidal (ombros largos afunilando até o quadril), recalculando a largura aparente conforme a rotação de tronco do golpe (`torsoTwist`).
- **Membros (braços e pernas):** Desenhe cápsulas cônicas com `<Path>` (mais largas no bíceps/coxa e mais estreitas no pulso/tornozelo, com articulações arredondadas).
- **Equipamento:**
  - **Luvas:** Forma estilizada de luva de boxe com punho/munhequeira destacada, nunca um círculo puro.
  - **Calção:** Polígono curto cobrindo o quadril e início das coxas.
  - **Cabeça:** Perfil direcional com queixo encaixado (mostrando para onde o lutador olha/esquiva).
- **Profundidade e Cor:**
  - Membros do lado de trás (`rearArm`, `rearLeg`): `opacity={0.42}`.
  - Membro ativo do golpe: preenchimento/contorno em `colors.primary` (Ice Blue).

## 3. Biomecânica e Trajetórias
- **Curva `strikeAmount(p)`:**
  - `0.00` a `0.12`: leve antecipação/carga (recuo sutil de ombro ou flexão de joelho).
  - `0.12` a `0.35`: aceleração explosiva até o ponto de impacto.
  - `0.35` a `0.55`: sustentação breve no impacto.
  - `0.55` a `1.00`: retorno elástico (*ease-out*) para a guarda.
- **Arcos reais:** Golpes circulares (cruzados, ganchos, uppercuts, chutes circulares) devem interpolar a mão/pé ao longo de uma curva de Bézier quadrática, nunca em linha reta atravessando o peito.
- **Rastro e Impacto:** Entre `p = 0.15` e `p = 0.40`, renderize 2 cópias fantasma da luva ou canela com opacidade decrescente (`0.22` e `0.08`). No auge (`0.35 <= p <= 0.55`), oriente os risquinhos e arcos de choque no ângulo exato do vetor do golpe.

## 4. Integridade Técnica
- Preserve todas as assinaturas públicas de `Pose`, `GUARDS`, `MOTIONS` e `poseAt(code, p, stance)`.
- Ao finalizar qualquer ajuste, execute `npm run typecheck`, `npm run lint` e `npm test` para garantir 0 erros e 100% dos testes passando.
