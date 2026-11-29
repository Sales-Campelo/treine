# Áudios pré-gravados dos golpes (opcional)

Coloque aqui um MP3 por golpe e rode `npm run audio:clips`. O player passa a tocar a gravação real
no lugar da voz sintetizada para esse golpe. Golpes sem arquivo continuam com a voz neural pt-BR
(fallback híbrido: MP3 se existir → voz neural se não existir).

Nome do arquivo = chave da animação do golpe (sem `.json`) **ou** o código:

| Golpe | Arquivo |
|---|---|
| 1 Jab | `jab.mp3` |
| 2 Direto | `cross.mp3` |
| 3 Cruzado | `lead_hook.mp3` |
| 4 Cruzado direito | `rear_hook.mp3` |
| 5 Upper | `lead_upper.mp3` |
| 6 Upper direito | `rear_upper.mp3` |
| 1B / 2B / 3B | `jab_body.mp3` / `cross_body.mp3` / `liver_hook.mp3` |
| S1 / D1 / PB / BLK | `slip.mp3` / `roll.mp3` / `pullback.mp3` / `block.mp3` |
| K1 / K2 / K3 / T1 | `low_kick.mp3` / `body_kick.mp3` / `high_kick.mp3` / `teep.mp3` |
| KN1 / EL1 | `knee.mp3` / `elbow.mp3` |

Dicas: clipes curtos (0,3–0,8 s), sem silêncio no início/fim, mono, 64–96 kbps.
