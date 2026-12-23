# BLUE LOCK: DREAMS 3D — estructura del proyecto

Abre `index.html` en el navegador para jugar (todos los archivos deben quedarse en sus carpetas).

## Dónde está cada cosa

| Archivo | Qué contiene |
|---|---|
| `index.html` | Estructura de la página: menús, HUD, botones, overlays |
| `css/styles.css` | Estilos propios (lo demás usa Tailwind) |
| `js/config.js` | Constantes del juego, duración, mapeo 2D → 3D |
| `js/escena.js` | Escena Three.js, cámara, renderer, calidad en móvil |
| `js/estadio.js` | Cancha, porterías y estadio |
| `js/controles.js` | Teclado y controles táctiles |
| `js/jugadores-datos.js` | Base de datos de jugadores y utilidades |
| `js/quimica.js` | Rasgos y sinergias entre jugadores |
| `js/materiales-uniformes.js` | Materiales compartidos y uniformes (KitSystem) |
| `js/cabello.js` | Peinados 3D |
| `js/modelos-3d.js` | Modelos del balón, jugadores y banca |
| `js/estado-partido.js` | Marcador, goles, estadísticas del partido |
| `js/balon.js` | Clase `Ball` (física del balón) |
| `js/jugador.js` | Clase `Player` (movimiento, IA, habilidades) |
| `js/fx-y-preferencias.js` | Efectos visuales y preferencias guardadas |
| `js/equipos-rivales.js` | Equipos rivales predefinidos |
| `js/formaciones.js` | Formaciones y recomendación de posiciones |
| `js/menu-alineacion.js` | Menú previo, alineación, tácticas, post-partido |
| `js/medio-tiempo-y-final.js` | Medio tiempo, inicio y final del partido |
| `js/simulacion.js` | `update()`, colisiones, cámara y render |
| `js/eliminatorias.js` | Modo Eliminatorias (reglas arriba del archivo, paneles de fichaje/derrota/final) |
| `js/bucle-principal.js` | Bucle principal y arranque del juego |

## Reglas importantes

- **El orden de los `<script>` en `index.html` importa.** Los archivos comparten variables globales; si creas uno nuevo, agrégalo en el lugar correcto de la lista.
- Una función definida en un archivo posterior se puede usar *dentro de otras funciones* de archivos anteriores, pero no en código que se ejecute directamente al cargar.
- El arranque (`resetPositions(false)` y `requestAnimationFrame(gameLoop)`) está al final de `bucle-principal.js`; debe quedarse en el último archivo.

## Datos de jugadores

Cada jugador en `js/jugadores-datos.js` tiene `nat` (nacionalidad, ver `NATIONS`) y `pos` (posición principal, ver `POS_META`).
`LB`/`RB` cuentan como defensa. El modo Eliminatorias usa `pos` para recomendar fichajes y decidir a quién pierdes.


## mecanicas.js — mecánicas por stats y rasgos (nuevo)
Todo el ajuste está en el objeto `MECH` (arriba del archivo); `MECH.enabled.<nombre> = false` apaga cada mecánica.
- Regate: duelo CON (atacante) vs ENT (defensor), dash de salida por ACE, defensores vencidos quedan aturdidos.
- Con balón: -11% de velocidad en sprint (casi nada con CON alto) e inercia de giro (CON bajo pierde 85-95% al girar 180°).
- FON bajo + estamina <40%: pases/tiros imprecisos. CON del portador resta probabilidad de robo.
- Pase adelantado (lead pass) a la carrera del receptor (PAS).
- Sinergias de stats: VEL+ACE (sprint +4%), CON+DIS (rosca x1.8), POT+DIS (tiro +7%), ENT+POT (hombro más fuerte).
- Rasgos nuevos (iconos en `quimica.js`): anti_dribble, man_marker, header_specialist (+animación 'header' en sync3D), sniper, ghost.
- Asignados en `jugadores-datos.js` a los personajes sugeridos.

### Segunda tanda de mecanicas.js
Primer toque aéreo por CON (<72 se escapa 25-45 px, 90+ queda muerto), segundo aire (FON≥80 recupera caminando), disparo rápido (DIS>90, animación 10 en vez de 16 frames), barrida torpe/limpia por ENT, despeje largo por POT, rebote largo del portero ante tiros con POT>90, pase de primera (PAS>85 y CON>82), curva escalada por DIS, Francotirador conserva más velocidad de balón. Interruptores en `MECH.enabled`.

## Modo 11 vs 11 y festejos (nuevo)
- `config.js`: `FIELD_WIDTH/HEIGHT/GOAL_WIDTH` ahora son `let` y se fijan por modo con `applyFieldForMode()` (estadio.js), que reconstruye el estadio (`stadiumGroup`). Tamaños: 2-4 → 800x450, 5 → 920x510, 7 → 1040x570, 11 → 1280x720. La cámara TV se escala con la cancha.
- 11 vs 11: 10 jugadores de campo + portero elegible (`#gkSelect`: Gagamaru, Blue Lock Man, Fukaku, o Aryu/Aiku de emergencia). Roles nuevos `LB`/`RB` (formaciones.js, IA en jugador.js), formaciones y coordenadas en `computeLineupFieldCoords` (16). Fatiga por bloques (defensas solo esprintan con balón en su mitad), pickups de estamina por promedio de línea <25%, cambio de jugador entre los 3 más cercanos, y LOD de animación 3D.
- `festejos.js`: festejo de gol de 3.5 s (`celebrationState`): salto a la espalda / abrazo / carrera en solitario con poses firma, rivales cabizbajos, cámara sobre el goleador. Se apaga con `CELEBRATION.enabled = false`.

## Cambios recientes
- **IA vs IA**: selector junto al modo (`#controlSelect`, variable `aiVsAi`). Reemplaza al modo "3vs3 Test"; funciona con cualquier modo.
- **Porterías**: crecen con la cancha (`FIELD_PRESETS.g` y `GOAL_Z_MAX`, que también es la altura de gol). En 11v11: 172 de ancho y ~4.7 de alto.
- **Equipos predefinidos** para tu lado y el rival (`RIVAL_TEAMS` en equipos-rivales.js; `gk:` fija el portero en 11v11). Vista previa: cada equipo dentro de su mitad.
- LB/RB ya no se repiten (como LW/RW, al elegir uno el otro jugador toma el rol anterior).

### Huecos 'npc' en los equipos de 11 (candidatos a agregar)
Bastard München: LB, CB, RB · Paris X Gen: LB, CB, RB y portero · Ubers: RB, LW, RW y portero · Manshine City: LB, CB, RB, CDM, LW (+ Junichi Wanima) · FC Barcha: LB, CB×2, RB, CDM, CM, ST · Leyendas/World Five: LB, CB×2, RB · New Gen XI: LB, CB, RB, ST.

## Celulares como control (nuevo)
1. Instala Node.js (nodejs.org) una sola vez. Doble clic a `INICIAR.bat` (o `node servidor.js`) y abre **http://localhost:3000** en la PC (no abras `index.html` como archivo: así no hay servidor).
2. Pulsa el botón 📱 (abajo a la derecha): sale un QR para el equipo AZUL y otro para el ROJO. Escanéalos con cada celular (misma red Wi-Fi). Si el firewall de Windows pregunta, permite Node en redes privadas.
3. Azul = tu equipo (se mezcla con teclado/gamepad). Rojo = tu rival: mientras haya un celular rojo conectado, deja de ser IA y ese celular controla a su jugador activo.
- Archivos: `servidor.js` (HTTP + WebSocket sin dependencias), `pad.html` (el control), `js/control-remoto.js` (recibe los controles; `REMOTE.red` son las entradas del rojo), `INICIAR.bat`.
- Control: joystick izquierdo = mover/apuntar; TIRO, PASE, REGATE, SPRINT, CAMBIO, PAUSA.

## Cambios recientes
- **QR / IP**: en el modal 📱 hay un selector de IP (las IPs de tu red local, la más probable primero) y "Otra IP…". Se recuerda la elección. Ej.: `http://192.168.1.73:3000/pad.html`.
- **Pared cercana transparente**: el muro/grada del lado de la cámara es casi invisible para ver los festejos.
- **pad.html**: mismos controles que el táctil (joystick flotante a la izquierda; CAM, SPR, REG, PAS, DIS a la derecha). PAS/DIS/REG se disparan al soltar y aceptan arrastrar para dirigir. Pantalla completa (botón "Toca para jugar") y horizontal; en vertical pide girar el celular. En iPhone no existe fullscreen web: usa "Compartir → Añadir a pantalla de inicio".
- **Cambio automático**: ahora solo cambia si el candidato es claramente mejor (histéresis + mínimo 30 frames entre cambios), sin parpadeo entre dos jugadores cercanos.
- **Repetir jugadores**: `allowDupes = true` en `js/config.js` (ponlo en `false` para volver a jugadores únicos).

## Menú por pasos
1. **Partida**: modo (2v2…11v11), IA vs IA, nivel, uniformes.
2. **Tu equipo**: eliges personajes (vista 3D con stats y color de carta), y ahí mismo acomodas posiciones en una cancha grande (solo tu mitad) y tus **cambios** (1 por modo; **3 en 11 vs 11**). Si cambias un personaje conserva su posición.
3. **Rival**: misma interfaz (equipo predefinido, personajes con vista 3D, posiciones) y sus cambios (el rival los aplica solo en el medio tiempo, sustituyendo a los más cansados).
4. **Confirmar**: la pizarra con ambos equipos, cada uno en su mitad, para retoques sin 3D.
- En el medio tiempo eliges por quién entra cada jugador de tu banca.
- Eliminatorias salta el paso del rival (se ajustará después).
- **Celular**: arriba del pad aparece `#número Nombre · Posición` del jugador que controlas en ese momento.

## Repetición del gol (fase 1)
- `js/repeticion.js`: en cada `update()` se guarda una instantánea (posición, pose y animación de los 22 jugadores y del balón) en un buffer circular de **200** (~9 s de juego). No se re-simula: se escribe el estado en los jugadores y se dibuja normal.
- Tras el gol corre el festejo y, al terminar, se reproduce el clip con las **3 cámaras** (TV, seguimiento, aérea en cámara lenta) y luego el saque normal. Saltar: clic/toque, Espacio/Esc/Enter o el botón CAM del celular.
- Se ajusta en `REPLAY` (arriba del archivo): `capacity`, `clipFrames`, y por cámara `rate` (velocidad) y `tail`. Se puede desactivar con la casilla "🔁 Repetición de goles" del menú.
- Siguientes fases: guardar clips en IndexedDB y reel de highlights al final; disparadores para faltas/tiros libres (`Replay` ya es agnóstico al evento).

## Paso "Tu equipo" = misma interfaz que "Rival"
Filas `Jugador n (POS)` con personaje + posición, vista 3D con stats/carta a la derecha, cancha de tu mitad abajo, equipo predefinido/azar/recomendar arriba y tus cambios dentro de la misma lista.

## Cansancio (estamina)
Medido en partidos IA vs IA: antes la estamina media caía a ~20 en 40–60 s (modos 3/5) y 11v11 tenía 85 % de jugadores bajo 40. Cambios (objeto `STAMINA` en `js/fx-y-preferencias.js`):
- `sprint: 0.6` — el esprint gasta 40 % menos.
- `jogRecover: 0.3` — trotar recupera parte de la estamina.
- `lockLow: 28 / lockHigh: 55` — la IA deja de esprintar bajo 28 y vuelve sobre 55 (el portador del balón sí puede), así se turna en vez de agotarse.
Ahora la media ronda 55–70 % en 3v3/5v5 y ~85–90 % en 11v11. Si aún los sientes cansados, baja `sprint` (p. ej. 0.45); si muy frescos, súbelo.

## Peinados 3D por forma
- `js/cabello.js`: además de los estilos de color (solid / layered / gradient) ahora hay **formas**: `swept`, `medium`, `fluffy`, `bun`, `mohawk_mullet`. Se asignan en `HAIR_SHAPE_BY_ID` (no hace falta tocar `jugadores-datos.js`); también se puede poner `hairShape: '...'` dentro de un personaje.
- Lote 1 (Maestros): Lavinho, Gagamaru, Cavasoz (wiki) y Sae, Teddy, Ness, Luna (según imágenes de referencia). Formas añadidas: `spiky_back`, `messy`, `topknot`, `messy_bob`, `slick`.
- `HAIR_COLOR_BY_ID` corrige solo visualmente los colores de cabello según las referencias (Sae rosa, Teddy verde-agua/blanco, Ness ceniza→magenta, Luna rubio). Bórralo si prefieres los colores de tu archivo de datos.
- Para agregar una forma nueva: una función en `HAIR_SHAPES` (piezas sencillas: cajas/esferas) y una línea en `HAIR_SHAPE_BY_ID`.
- Lote 2: `book` (raya al centro, "libro abierto": Kaiser, Nanase, Snuffy), `book_wavy` (Chris Prince), `forward_spike` (Barou, mechón rojo = color secundario), `spiky_all` (Kunigami), `long_loose` (Chigiri, Aryu).
- Lote 3: `book_side` (Yukimiya, Kira), `spiky_top` (Karasu), `side_bang` (Otoya), `spiky_tall` (Shidou), `spiky_red` (Barou, reemplaza a `forward_spike`), Reo y Hugo con `book`, Lavinho rehecho (laterales a cuadros, copete en abanico hacia atrás, cabello atrás), Teddy con las puntas hacia un lado.
- Ajustes lote 3: Karasu (pocos picos hacia atrás + flequillo en bloques), Hugo con `book_side`, Sae `spiky_book_side`, Shidou `spiky_swept` (picos largos hacia atrás, puntas rosas, mechón rosa al frente), Bachira `bachira_nape` (negro con mechón amarillo en la nuca). Barou, Otoya, Shidou y Bachira ya no llevan la capa de color en toda la cúpula (`hairStyle: 'solid'` en `HAIR_COLOR_BY_ID`): el color secundario solo va en sus mechones.
- Bachira rehecho con tu referencia (flequillo recto, laterales negros con capa inferior amarilla a los lados y la nuca). Zantetsu usa el corte de Karasu con sus propios colores.

## Visor de cabellos (`visor-cabellos.html`)
Abre el archivo en el navegador (con internet, para three.js). Muestra los 60 personajes en 3D: buscador, filtros (con/sin forma propia, por carta), vistas Frente/Lado/Espalda, girar, solo cabezas, clic para acercar. Para cambiar un corte edita `HAIR_SHAPE_BY_ID` en `js/cabello.js`.
Nuevos: Adam Blake = `book_side`; Sendou = `slick_long` (copete de Luna + melena suelta de Chigiri).

## Banda de sustituidos
En la pantalla final aparece una banda "🔁 JUGADORES SUSTITUIDOS" con el jugador que salió y su calificación (también sigue en la tabla de calificaciones).

## Piernas (L_leg / R_leg), rasgo Trivela y disparo cargado
- `js/piernas.js`: `L_leg` y `R_leg` (1-5) por personaje, como en EA FC: izq 3 / der 5 = diestro, izq 5 / der 3 = zurdo, 5 y 5 = ambidiestro. Se ven como estrellas en la tarjeta. Edita `LEG_BY_ID` (por defecto 3/5).
- 1=20 %, 2=40 %, 3=60 %, 4=80 %, 5=100 % del `dis` (tiros) o `pas` (pases) con esa pierna. La pierna floja es además menos precisa.
- La pierna se elige por el ángulo respecto al cuerpo: al frente gana la mejor; a más de 60° a un costado se usa la contraria.
- **Trivela** (Rin): con ángulo incómodo sigue con su mejor pierna al 85 % de precisión en lugar de cambiar a la floja.
- DIS: toque = disparo rápido. Mantener = cargar (barra abajo, ~0.35 s hasta el máximo, fuerza hasta x1.35): el jugador se queda quieto, el stick/WASD solo da la dirección del tiro y la rosca/globo (flechas o gesto) se toma aparte al soltar. El tiro cargado respeta tu ángulo (sin ayuda al palo), así salen goles olímpicos. Ajustes en `SHOT` (js/mecanicas.js).
- La IA usa pierna, tiros cargados ocasionales y calcula el ángulo para que su rosca entre (`Mech.solveCurveAim`).

## Rasgos de comportamiento (IA sin balón)
- **Cazagoles** 🎯: ya no espera arriba todo el partido; solo hace la carrera al segundo palo cuando su equipo tiene el balón y este ya pasó los 3/4 de cancha hacia el ataque. Antes de eso juega según su posición.
- **Genio** 👁️: se abre a buscar la mejor línea de pase (evalúa posiciones alrededor del portador, premia carril sin rivales, espacio libre y avance, evita amontonarse con compañeros; recalcula cada ~12 frames).
- **Inseguro** 🫣 (nuevo; Igarashi y Tokimitsu): se pega al compañero de mayor GRL para darle apoyo corto (del lado contrario al rival más cercano) y, cuando pasa, prefiere dársela a él. No aplica a los centrales.

## Minimapa
`js/minimapa.js`: minimapa abajo al centro con todos los jugadores (puntos del color principal del uniforme; si los dos equipos quedan parecidos, el rival toma un color contrastante), porteros con punto central, aro amarillo en el jugador que controlas y el balón en blanco. Tecla **M** o clic sobre él para ocultar/mostrar. Se oculta en menús y repeticiones.

## Inercia de giro (elección de pierna)
Cada jugador guarda un "buffer" de giro (`turnMomentum`, suavizado y con decaimiento ~0.5-0.8 s tras detenerse). Si disparas/pasas viniendo de girar en **sentido horario** usa la **pierna izquierda**; en **antihorario**, la **derecha**: esa pierna amplía su zona cómoda (+30°) y se prefiere sobre la otra. Si no giraste (o ya pasó el buffer) manda la regla normal de calificación/ángulo. Ajustes en `TURN` (js/piernas.js).

## Curva natural del golpeo
Ningún tiro sale perfectamente recto: con la zurda el balón se abre un poco a la derecha y con la diestra a la izquierda (≈9 px de desvío en 200 px). Se suma a la rosca que pidas. Ajusta `LEG_DRIFT` en js/piernas.js (0 = sin efecto). La IA no lo compensa, así que también falla un poco.

## Rosca más abierta
`CURVE_K` (js/config.js) controla cuánto se cierra la rosca por frame: bajó de 0.035 a 0.018, así el arco es más abierto y progresivo (hay que apuntar más hacia afuera y el balón vuelve despacio). Súbelo si la quieres más cerrada.

## Zonas de tiro y lectura del portero (inspirado en DLS)
- **Zonas** (`SHOT_ZONES` en js/mecanicas.js): verde = dentro del área (tiro más preciso, ×0.7 de error); amarilla = rango medio (precisión normal si `dis` ≥ 75, si no hasta ×1.5 de error); roja = lejos (normal-ajustada con `dis` ≥ 88, si no ×1.6-2.4 de error; ×1.3 con `dis` alto). Aplica a humano e IA. Se muestra la etiqueta ZONA VERDE/AMARILLA/ROJA abajo y las zonas se pintan en el minimapa.
- **Portero**: cuando el rival con balón apunta a la portería a menos de ~36 % de la cancha, se desplaza hacia el punto donde cruzaría la línea de gol (más si el rival está cargando el tiro; el peso depende de ace+vel del portero, máx ~70 %). No lee la rosca, así que los tiros con efecto lo engañan.

## Barrida mejorada y bloqueo de tiros
- Bug corregido: un tiro rival fuerte ya no se queda pegado al pie del defensor. `Player.blockIncoming`: barriéndote desvías cualquier balón rival que vaya a más de 3.5 de velocidad (sale rebotado a menor velocidad); de pie, los tiros muy fuertes casi siempre se desvían y los medios se controlan según `con`. Los balones lentos siguen controlándose.
- La barrida ahora lleva un dash (`SLIDE.dash` 1.65 × sprint, antes 1.15; alcance de contacto `SLIDE.reach` 62 px, antes 48): ~59 px de recorrido, sirve para bloquear tiros lejanos y entrar mejor. Ajustes en js/mecanicas.js.
- Corrección extra: barrer al rival que ya soltó el balón (tiro/pase en vuelo) ya no te da el balón: solo lo derribas. Robas/cuenta como tackle únicamente si el balón estaba en sus pies.
- Regate rainbow (el "salto" del balón): antes el balón giraba en semicírculo alrededor del cuerpo; ahora sube sobre la cabeza (arco en Z de ~17) y cae un poco adelante, sin orbitar (js/balon.js).
- Salto de intercepción: en el aire ya no se puede iniciar un regate y, si había uno en curso, se cancela (`isDribbling = 0`) para que el balón no gire alrededor del cuerpo mientras el jugador está saltando.

## Acciones aéreas: control Nagi, chilena y cabezazo
- **Bajar el balón de un toque (estilo Nagi)** (`visualState 'trap'`, 18 frames): usa la pose que antes tenía la chilena (de frente al balón, pierna amortiguando). Se activa al controlar un balón aéreo.
- **Chilena** (`'bicycle'`, 26 frames): el personaje queda de espaldas al destino del tiro y gira ~157° hacia atrás con las piernas en tijera.
- **Cabezazo** (`'header'`, 12 frames, más corto que el del especialista que dura 18): ocurre al golpear de cabeza un balón alto (ball.z ≥ 10) en tiros/desvíos y despejes. Si el balón está bajo, no hay cabezazo.

## Personajes del Mundial Sub-20
- Añadido: **Innocent Onazi** (Nigeria U-20, delantero centro, 🇳🇬). Cabello con dos chongos y banda blanca (`twin_buns`). Dorsal y stats son PROPUESTA mía (la wiki solo da sus habilidades: agilidad/remate en el aire); ajústalos en js/jugadores-datos.js.
- Pendientes sin datos: Godwin Kuso, Oboabona y Bello (hermanos de crianza de Onazi, Nigeria U-20) — solo se mencionan por nombre, sin ficha.

## Rasgos aéreos: Acrobático y Cabeceador
- **Acrobático** 🤸 (Onazi, Nagi, Shidou, Kaiser): el control aéreo nunca se le escapa (`Mech.aerialTouch`), salta ~12 % más y lo intenta con más frecuencia (+30 %), la chilena es mucho más probable (+0.3) y el desvío/remate de volea sale ×1.3 más fuerte.
- **Cabeceador** 🦅: ahora solo afecta al remate de cabeza en el aire, más rápido: animación de 10 frames (antes 18) y recarga de 40 (antes 60). Ajustes en `MECH.header` (js/mecanicas.js).
- Onazi: ya no es Cabeceador, es Acrobático; stats ≈ un punto bajo Shidou/Rin (media ~81.6 vs 82.6 y 84.6) con físico y disparo altos (fon 88, pot 91, dis 90).

## Nigeria U-20 (propuesta)
Plantel REAL de 11 (dorsales/posiciones dados por el usuario; stats propuestos, "muy físicos, poco técnicos"): `agbim` (GK 1), `ezekiel` (CDM 4), `kaita` (LB 5), `ekpo` (CB 6), `sadiq` (CDM 7), `oboabona` (CB 8), `onazi` (ST 9), `kuso` (CAM 10, capitán, zurdo, grl 80), `bello` (RW 11), `momodu` (RB 14), `umaru` (LW 16). Todos menos Onazi tienen `insecure`.

## Uniformes: Nigeria U-20 y Ubers (nuevo diseño)
- `nigeria_u20` ("Nigeria U-20", grupo verde): franjas diagonales anchas verde/blanco, mangas verdes y short blanco. Se elige en el menú de uniformes como cualquier otro.
- `ubers` rediseñado: franjas verticales anchas blanco/negro (lados negros + banda central negra). Dorsal negro con contorno blanco.
- Ambos se dibujan en `drawClubTorsoKit()` (js/materiales-uniformes.js); ajusta anchos/ángulo ahí.

## Francia (plantel del manga, 4-2-3-1)
GK `renoir` (1), `hermes` (CB 2), `gabin` (CB 3), `delon` (LB 4), `bats` (CM 5), `charles` (6), `camus` (LW 7: man_marker + anti_dribble), `leyden` (RW 8: anchor, fon 98 / ent 92), `hugo` (CM 9, ahora FRA), `loki` (ST 10, capitán), `chapa` (RB 15). Stats de los nuevos: propuestos. Cabellos aproximados con formas existentes (`HAIR_SHAPE_BY_ID`). Equipos rivales: `francia3b`, `francia5`, `francia7`, `francia11`. Aún sin uniforme propio.

## Francia U-20: uniforme y ajustes
- Uniforme `francia_u20` (azul marino, cuello y costuras de hombro rojas con 3 rayas, gallo blanco, mangas/short con ribete rojo).
- Camus usa la forma de cabello de Neru (`spiky_crown`). Leyden grl 88, Kuso grl 85 (mínimo de plata), Onazi +1 (grl 87, con 85).

## Armas (bluelockarchive.com/es/weapons) — `js/armas.js`
- `WEAPON_DEFS`: efecto de cada arma (+N a un stat, rasgo existente, piernas) o `fx: null` (solo etiqueta, sin equivalente en el juego). `WEAPON_HOLDERS`: quién la tiene (solo personajes que existen en el juego).
- Mapeos principales: Físico→pot, Regate/Control→con, Pase/Centros→pas, Velocidad→vel, Aceleración/Agilidad→ace, Resistencia/Movilidad→fon, Presión/Robo→ent, tiros→dis, Metavision→Genio, Predator Eye→Cazagoles, Marcaje→Marcaje, Cabezazos→Cabeceador, Imitación→Camaleón, Ambidestreza→piernas 5/5. Bonos +1…+3 (tope 99).
- Se muestran como chips en la carta (menú de alineación). Sae ahora es zurdo (izq 5, der 4); Kunigami queda ambidiestro 5/5 por su arma.
- Ubers: agregada la franja horizontal negra central (frente y espalda).

## Selector de portero (11 vs 11)
Ahora se puede elegir: Gagamaru, Blue Lock Man, Fukaku, Renoir (Francia), Agbim (Nigeria), Bachman e Iemon. Se quitaron Aiku y Aryu como "jugador de emergencia" (`GK_CHOICES` / `GK_EMERGENCY` en js/menu-alineacion.js).

## Equipos de la Neo Egoist League (según el documento de plantillas)
- Nuevo `js/plantillas-clubes.js` (carga tras 05-jugadores-datos): ~34 jugadores de club sin ficha (Ndiaye, Gesner, Kiyora, Michelin, Canali, Rico, Moro, Lara, Damon, Agi, Kuon…). Stats PROPUESTOS por posición + nivel del club (`SQUAD_DEFS`); posiciones "no confirmadas" son suposiciones. Portero de Manshine = genérico `mgk`.
- 11 vs 11 reescritos con las alineaciones del documento: Bastard (4-4-2), PXG (3-4-1-2), Ubers (3-5-1-1), Barcha (4-3-3), Manshine (4-3-3), Japón U-20 (Neru RB / Darai LB, Kitsunezato RW / Sendou ST). Nuevo: Equipo Z. Quedan con NPC solo "Leyendas+World Five" y "New Gen XI" (el manga no revela su lista).
- 5 y 7 jugadores: los NPC de Barcha, Manshine y Japón se cambiaron por jugadores reales.
- Selector de portero: se añadieron Canali, Moro y el de Manshine.

## Inglaterra U-20 (casi a la par de Francia U-20)
Nuevos: `rooke` (GK), `goodman`, `niang`, `childs`, `skelton`, `acheampong` (capitán, CAM), `exum` (suplente, marcaje). Damon, Arthur, Swift y Agi (ya existían como jugadores de Manshine) suben de nivel (`ENG_U20_BOOST` en 05a). Lockhart y Teddy ya existían. Posiciones de Niang/Childs/Skelton/etc. no confirmadas (propuestas). Equipos: `inglaterra` (3), `inglaterra5`, `inglaterra7`, `inglaterra11`. Los dorsales son los de cada ficha (Arthur #8, Agi #9 en vez de #5/#20 de la selección).

## Posiciones de banda: CBL/CBR y LM/RM
- Nuevos roles (11 vs 11; LM/RM también en 7): **CBL/CBR** (lateral que juega de central: muy defensivo, no pasa del medio campo, cierra por dentro) y **LM/RM** (interior de banda a la altura del medio campo: sube menos que un extremo, retrocede con el bloque; para 4-4-2 / 4-2-3-1).
- Son variantes, no reemplazos: LB/RB y LW/RW siguen existiendo. Solo puedes tener UNO por lado: LB **o** CBL, RB **o** CBR, LW **o** LM, RW **o** RM (al elegir uno, el que ocupaba ese lado intercambia rol). Sí puedes combinar CBL + RB, LM + RW, etc.
- Código: `ROLE_BASE`, `ROLE_SIDE`, `resolveSideConflict` en js/formaciones.js. `Player.role` guarda el rol base (la IA no cambia) y `Player.variant`/`deepFB`/`wideMid` ajustan el comportamiento (js/jugador.js). Valores a tunear: tope 0.46·W de CBL/CBR, ×0.45 de empuje y tope 0.68·W de LM/RM.
- Plantillas nuevas en la recomendación 11v11 (4-4-2 y 4-2-3-1 con interiores); Bastard usa LM (Grim) y PXG usa LM/RM (Nanase/Zantetsu).

## Inglaterra U-20 11v11: formación inicial y plan de medio tiempo
- Inicio (4-2-3-1): Rooke; Swift LB, Damon CB, Goodman CB, Arthur RB; Skelton y Niang CDM; Childs LW, Acheampong CAM, Teddy RW; Agi ST. Banca: Lockhart, Exum.
- Medio tiempo (automático, campo `second` del equipo en js/14): entran Lockhart por Agi y Exum por Arthur; Niang LB, Swift RB, Skelton CDM, Exum CM, Acheampong CAM, Teddy LW, Childs RW, Lockhart ST. Cualquier equipo predefinido puede usar `bench` y `second` igual.

## Rasgo Depredador 🐺 y zonas de gol (`js/depredador.js`)
- 3 zonas cerca del área chica del arco rival: 2 de **segundo palo** (una por lado; tiro al palo lejano) y 1 **central** (sombrero si el portero está cerca; si no, tiro al ángulo lejos del portero). Posiciones en `Predator.zones()` (escalan con el campo).
- Al entrar el balón propio al último cuarto (3/4) se tira el dado por jugador: **Depredador 85% · Genio 15% · ambos 95%** (`PRED.pPredator/pGenius/pBoth`). Se reinicia cuando se pierde el balón o sale del último cuarto.
- **IA** activada: corre a su zona (la que corresponde al lado del balón; si hay varios se reparten), los compañeros le buscan el pase (+55) y al tener el balón dentro remata con 25% del error normal.
- **Tú** con un Depredador/Genio activado: ves las 3 zonas como círculos rojos en el piso (estilo marca de pase) y, si disparas dentro de una, el ángulo se acomoda solo (rápido o cargado).
- Tienen Depredador (vía arma Predator Eye): Onazi, Loki, Yukimiya, Kaiser, Rin, Barou, Teddy. (Cazagoles/poacher sigue siendo otro rasgo.)

## Uniforme Inglaterra U-20 (`inglaterra_u20`)
Blanco con cuello y costuras raglan azul marino, cruz roja de doble línea (barra horizontal en el pecho + barra vertical), escudo, mangas con puño azul y dorsal azul marino. Se dibuja en `drawClubTorsoKit()`.

## Bachira
Aceleración 86→93 y disparo 84→90 (el regate no se lucía). GRL sin cambios.

Bachira: pase 84→90 y recarga de regate −30% (`dribbleCdMult: 0.7` en su ficha; funciona para cualquier personaje).

## Yukimiya / Zantetsu / Chigiri
Yukimiya vel 90 ace 90 con 90 pas 80 dis 88 (grl 84, al nivel de Bachira pero más veloz). Carrera Zantetsu vs Chigiri: Zantetsu ace 98 (arranque), Chigiri vel 95 ace 90 (velocidad punta). Zantetsu va delante ~25 cuadros (arranque) y Chigiri lo rebasa y se le va alejando (≈+27 px a 60 cuadros, +52 a 90). El arranque usa `ace` (26 cuadros) y después manda `vel`.

## Portero rival, IA vs IA con medio tiempo y cambios automáticos
- 11 vs 11: nuevo selector **🧤 Portero rival** (Automático = el del equipo, o cualquiera de la lista; no puede ser el mismo que el tuyo). `rivalGkChoice` en js/16.
- **IA vs IA**: a mitad del partido se pausa con el aviso "MEDIO TIEMPO" (marcador incluido) y a los 2 s regresa al saque inicial (`aiVsAiHalftime` en js/17).
- En IA vs IA los selectores de cambios (local y rival) se ocultan; ambos equipos hacen los cambios solos (plan del equipo predefinido, o los más cansados por la banca; las bancas se llenan solas con la del equipo predefinido o los mejores GRL libres: `autoFillBenches`). Funciones compartidas con el modo contra la IA: `autoSwapTeam(team)`.

## Japón U-20 (11v11): en el medio tiempo entra Shidou por Kitsunezato (Shidou ST, Sendou pasa a RW). Banca: Shidou.

## Corrección IA vs IA
Los selectores de banca (local y rival) y de portero vuelven a estar disponibles en IA vs IA; solo la ejecución de los cambios en el medio tiempo es automática. Si dejas una banca vacía, se llena sola al empezar.

## Defensas y delanteros: posicionamiento (js/jugador.js, `DEF_PUSH` y `ATT_DROP`)
- Los defensas suben menos con balón propio: centrales con tope en 0.50·largo de cancha (el último hombre 0.42), laterales 0.54 (CBL/CBR 0.42). Antes los centrales seguían la línea del último rival hasta casi 0.68+.
- Causa del "delantero pegado al área chica": siempre se elegía a alguien como corredor de segundo palo aunque el balón estuviera en tu campo. Ahora solo existe cuando el ataque ya pasó 0.62 de la cancha (`ATT_DROP.finalThird`); antes de eso los delanteros bajan a recibir.
- Cuando el equipo defiende, el delantero ya no se queda en el medio campo: baja hasta 0.36 de la cancha siguiendo el balón (+170 px) para ser salida de contra (`stLow`, `stTrack`).

## Limpieza de menús
- Se quitó la sección "Armas" de la carta (las armas siguen aplicando sus bonos a stats/rasgos internamente; solo ya no se muestran).
- Reacciones químicas con etiqueta limpia: "Nombre + Nombre · Pared / Asistidor / Defensa" (`synergyLabel` en js/quimica.js).
- Menú principal sin textos entre paréntesis en modo, nivel y uniformes ("3 vs 3", "IA vs IA", "Competencia", "Automático"…).

## Portero 11v11 y nombres de archivos
- En 11 vs 11 el portero ahora cubre toda el área chica: profundidad 128 px (antes 85) y 74 px a cada lado del arco (antes 22). En los demás modos queda igual.
- Los archivos de `js/` ya no llevan numeración (`config.js`, `plantillas-clubes.js`, `depredador.js`...). El orden de carga sigue igual, definido por los `<script>` de `index.html` y `visor-cabellos.html`.

## Dificultad (Fácil / Medio / Difícil) y conducción
- "Nivel Rival" ahora es **Fácil** (antes Amistoso), **Medio** (antes Competencia) y **Difícil** (nuevo). Las preferencias guardadas se migran solas.
- **Difícil** (rival, o ambos en IA vs IA): corre ~5% más, pasa más seguido (+30% de probabilidad y acepta pases menos claros), intercepta pases con mayor radio (+50% y +3 px), barre ~25% más y roba el balón ~35% más.
- **Conducción**: un jugador con buena estamina (>45) y control alto, o velocidad+aceleración altas, ya no suelta el balón si tiene el carril libre (sin rival a menos de 58 px). El efecto sube con las stats y es mayor en los banderos (rasgo Bandero). Se aplica en todas las dificultades.
- Ajustes en `hardAI()` (`fx-y-preferencias.js`) y en `jugador.js` (bloque `keepK`).

## Control por gestos, PVP y QR
- `pad.html` (celular) ahora usa **gestos** por defecto; el botón de arriba cambia a **Botones** (se recuerda). Mitad izquierda: joystick flotante. Mitad derecha: **toque** = pase (J) · **deslizar** = tiro (K) hacia esa dirección, y si mantienes el dedo al final del deslizamiento cargas el tiro · **mantener** (0.2 s) = sprint mientras lo sostienes · **2 dedos** (toque) = regate; **2 dedos deslizando** = regate dirigido · **doble toque a la izquierda** = cambiar jugador. Hay avisos (PASE, TIRO, REGATE, SPRINT) y vibración.
- **PVP automático**: al conectarse los celulares AZUL y ROJO, "Jugador vs IA" cambia solo a **👥 PVP** (también existe en el menú). Si se desconecta uno, vuelve a Jugador vs IA.
- **Medio tiempo con celular rojo**: el modal muestra además la formación y el cambio del equipo ROJO (se eligen en la PC); el rojo recupera +10 de stamina como el azul. Sin celular rojo el rival cambia solo.
- QR más grandes y separados.

## Control: carta de fondo y pausa
- El celular muestra de fondo la **carta del jugador que controlas** (GRL, posición, dorsal, 8 stats, rasgos, color de bronce/plata/oro/especial) con un busto estilizado (piel y cabello reales, no un modelo 3D). Se actualiza al cambiar de jugador.
- Botón de **pausa** más grande y centrado arriba; el botón Gestos/Botones pasó a la esquina derecha.

## Control: botones grandes y joystick +50%
- En modo Botones, los botones ocupan toda la mitad derecha (CAM/SPR/REG arriba, PAS/DIS grandes abajo).
- El joystick es 50% más grande (base y perilla) en gestos y botones.

## Gestos v2, automatismos, finta y medio tiempo PVP
- **Toque**: con balón = pase; sin balón = cambiar de jugador. **Deslizar**: con balón = tiro (a los lados respecto a tu apuntado = rosca); sin balón = entrada; con balón aéreo cerca (<170 px) = cabezazo/chilena hacia donde deslizas. **Toque + deslizar** = tiro con globo. **Doble toque** = finta. Mantener = sprint; 2 dedos = regate. El toque espera 170 ms (`TAP_DEFER` en `pad.html`) para distinguir doble toque; bájalo si lo sientes lento.
- **Finta** (`feintBait` en `mecanicas.js`, cuesta 10 de stamina, 3.5 s de recarga (`FEINT_CD_MS`; rasgo **🎭 Fintero** (Nagi y Karasu): 5 fintas seguidas antes de recargar; aplica también al amago con teclado)): rivales a <135 px se lanzan a la entrada y quedan aturdidos; el portero a <280 px sale en picada; tú recibes un arranque de velocidad. No afecta a rivales controlados por una persona.
- **Presión automática**: sin balón, con sprint apretado y a <36 px del rival con balón, da hombro (J) solo cada ~0.4 s. Funciona también con teclado (Shift).
- **Salto automático** al control cuando el balón aéreo viene hacia ti.
- El círculo de selección del equipo rojo es **rojo**.
- Medio tiempo en PVP: dos tarjetas (azul a la izquierda, rojo a la derecha) y el modal ya no se corta (hace scroll).

## Navegar los menús con control / celular
- Nuevo `js/navegacion-menu.js` (`MenuNav`). Cuando hay un menú abierto (menú principal, medio tiempo, resultados, eliminatorias, QR), el foco (borde cian) se mueve al elemento más cercano en la dirección elegida.
- **Control conectado:** D-pad o stick izquierdo = mover (mantener repite) · **A/✕** = OK · **B/○** = atrás. Con el foco en una lista, izquierda/derecha cambia la opción y A pasa a la siguiente.
- **Celular (gestos):** joystick o deslizar = mover · toque = OK · doble toque = atrás. **Celular (botones):** joystick = mover · PAS = OK · DIS/REG = atrás. El celular muestra "MODO MENÚ" mientras tanto.
- **Táctil en pantalla:** los menús ya se tocan directamente.
- En menús los botones no disparan acciones de juego.

## Modelo con rodillas/codos y Editor de animaciones
- **Modelo**: brazos y piernas ahora son de dos tramos (muslo + pantorrilla con rodilla, brazo + antebrazo con codo), redondeados y con articulaciones esféricas y manos. `buildPlayer3DMesh` devuelve además `leftKnee/rightKnee/leftElbow/rightElbow`. Las animaciones por código siguen igual y `applyJointBend()` (en `jugador.js`) dobla rodillas y codos según el balanceo de cada extremidad (carrera, chute, chilena, barrida…).
- **Editor de animaciones**: abre `editor-animaciones.html` (en la misma carpeta que `js/`, con el navegador; con internet por Three.js). Usa el modelo real del juego (elige personaje y equipo), edita frame a frame cada articulación (cuerpo, brazos, codos, piernas, rodillas, balón), onion skin, reproducción, espejar, intermedios, plantillas con las animaciones actuales del juego (`js/animaciones-base.js`) y guarda tu trabajo en el navegador.
- **Exportar**: botón "Exportar al juego" → guarda el resultado como `js/animaciones-usuario.js` (reemplaza el archivo). Un clip con el nombre de un estado (`kick`, `trap`, `bicycle`, `header`, `tackle`, `dive`, `jump`, `sprint`, `walk`, `dribble1`…`dribble5`, `celebrate_run`, `idle`) reemplaza esa animación en partida; los clips que no coincidan no afectan nada. Se puede desactivar un clip con "Activo en el juego".
- Motor: `js/animaciones-custom.js` (`AnimClips`). Los estados de acción avanzan con el temporizador del juego; `sprint/walk` con el ciclo de pasos.

## Creador de personajes (`creador-personajes.html`)
Ábrelo en el navegador (doble clic o desde tu servidor). Permite crear o editar personajes: nombre, dorsal, id, posición, nacionalidad (y **+ Nueva nación** con bandera emoji, aunque no exista en el manga), piel, pelo (colores, estilo y peinado de los existentes), pierna hábil, rasgos y los 8 stats + GRL.
- **Balance**: sugiere un GRL con una regresión sobre todos los personajes de campo del juego (muestra el margen de error), la carta/tier resultante y la suma de stats.
- **Comparar**: hasta 5 cartas de referencia con radar, tabla con diferencias (+/−), pierna y rasgos; "Más parecidos" lista los personajes más cercanos; "Usar de plantilla" copia stats/rasgos/pelo de una referencia.
- **Vista previa**: modelo 3D real del juego y carta.
- **Guardar**: "Guardar en mi lista" (navegador) y "Exportar al juego", que genera `js/personajes-custom.js`. Con "Guardar en el proyecto" eliges la carpeta del juego y lo escribe directo (Chrome/Edge); si no, descárgalo y reemplaza ese archivo. También exporta JSON. Si el id ya existe, el archivo sobrescribe sus campos (sirve para rebalancear personajes base).
- Los modelos de extremidades volvieron a ser **cuadrados** (estilo futbolito) manteniendo rodillas y codos articulados.
