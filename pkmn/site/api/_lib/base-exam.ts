import type { ExamQuestionInput } from "../../shared/exam.js";
import { type CardId, cardAnchor } from "../../shared/series-rules.js";

const card = (id: CardId) => ({ en: cardAnchor(id), es: cardAnchor(id) });

const FAIR_PLAY = { en: "fair-play", es: "juego-limpio" };
const DURING_THE_RUN = { en: "during-the-run", es: "durante-la-partida" };
const THE_LEAGUE = { en: "the-league", es: "la-liga" };
const RIVALS_PCS = { en: "rivals-pcs", es: "el-pc-de-los-rivales" };

export type BaseQuestion = ExamQuestionInput & { key: string };

const SERIES_2: BaseQuestion[] = [
  {
    key: "new-game",
    question: { en: "Which save do you play the series with?", es: "¿Con qué partida juegas la serie?" },
    answers: [
      { text: { en: "A new game, started with the download from the site", es: "Con una nueva, empezada con la descarga de la web" }, right: true },
      { text: { en: "One I already had of Pokémon Z, opened with the download from the site", es: "Con una que ya tuviera de Pokémon Z, abierta con la descarga de la web" }, right: false },
      { text: { en: "Any save, as long as it has no badges yet", es: "Con cualquiera que aún no tenga medallas" }, right: false },
    ],
    why: {
      en: "The series' rules only hold in a new game started with your download. A save from another Pokémon Z plays without them.",
      es: "Las reglas de la serie solo valen en una partida nueva empezada con tu descarga. Una que traigas de otro Pokémon Z se juega sin ellas.",
    },
    section: card("saving"),
  },
  {
    key: "fainted",
    question: { en: "One of your Pokémon faints against a trainer on a route. What happens to it?", es: "Un Pokémon tuyo se debilita contra un entrenador en una ruta. ¿Qué pasa con él?" },
    answers: [
      { text: { en: "It can fight again after a visit to the Pokémon Center", es: "Puede volver a combatir tras pasar por el Centro Pokémon" }, right: false },
      { text: { en: "It is dead, and no item or Pokémon Center brings it back", es: "Está muerto, y ningún objeto ni Centro Pokémon lo devuelve" }, right: true },
      { text: { en: "It comes back when you win the next badge", es: "Vuelve cuando ganas la siguiente medalla" }, right: false },
    ],
    why: {
      en: "It is a Nuzlocke: fainted means dead. Nothing you do in the story brings it back; an admin may revive one, but only to settle a case.",
      es: "Es un Nuzlocke: debilitado significa muerto. Nada de lo que hagas en la historia lo devuelve; un admin puede revivir a uno, pero solo para resolver un caso.",
    },
    section: card("nuzlocke"),
  },
  {
    key: "first-encounter",
    question: {
      en: "The challenge has started. The first wild Pokémon you meet on a map isn't shiny, and you have never had one of its family. You run away. What happens?",
      es: "Tu desafío ya ha comenzado. El primer Pokémon salvaje que te sale en un mapa no es shiny, y nunca has tenido a ninguno de su familia. Huyes. ¿Qué pasa?",
    },
    answers: [
      { text: { en: "Nothing: you can catch the next one you meet there", es: "Nada: puedes capturar al siguiente que te salga allí" }, right: false },
      { text: { en: "You can only catch that same species there", es: "Allí solo puedes capturar a esa misma especie" }, right: false },
      { text: { en: "The map is used up, as if you had caught it", es: "El mapa queda gastado, como si lo hubieras capturado" }, right: true },
    ],
    why: {
      en: "Only the first encounter counts. Caught, fled, won or lost, it uses up the map, and from then on only a shiny or another exception can be caught there.",
      es: "Solo cuenta el primer encuentro. Lo captures, huyas, ganes o pierdas, gasta el mapa, y desde entonces allí solo puedes capturar un shiny u otra de las excepciones.",
    },
    section: card("captures"),
  },
  {
    key: "duplicate",
    question: {
      en: "Your Pidgey died long ago. On a new map, the first Pokémon you meet is a Pidgeotto that isn't shiny. What happens?",
      es: "Tu Pidgey murió hace tiempo. En un mapa nuevo, el primer Pokémon que te sale es un Pidgeotto que no es shiny. ¿Qué pasa?",
    },
    answers: [
      { text: { en: "If you don't catch it, the map stays free; if you catch it, it is used up", es: "Si no lo capturas, el mapa sigue libre; si lo capturas, queda gastado" }, right: true },
      { text: { en: "The map is used up, whether you catch it or not", es: "El mapa queda gastado, lo captures o no" }, right: false },
      { text: { en: "You can catch it and the map still stays free", es: "Puedes capturarlo y el mapa sigue libre" }, right: false },
    ],
    why: {
      en: "A family you have already had, even if yours has died, is a duplicate. You may skip it and wait for the next one, or catch it and use up the map.",
      es: "Una familia que ya has tenido, aunque el tuyo haya muerto, es un duplicado. Puedes dejarlo pasar y esperar al siguiente, o capturarlo y gastar el mapa.",
    },
    section: card("captures"),
  },
  {
    key: "strong",
    question: {
      en: "Your team already holds as many strong Pokémon as it may, and another of its members evolves into one. What happens?",
      es: "Tu equipo ya lleva todos los Pokémon fuertes que puede, y otro de sus miembros evoluciona y se convierte en uno. ¿Qué pasa?",
    },
    answers: [
      { text: { en: "The game stops the evolution", es: "El juego impide la evolución" }, right: false },
      { text: { en: "It evolves and goes to the PC", es: "Evoluciona y va al PC" }, right: true },
      { text: { en: "It evolves and stays in the team", es: "Evoluciona y se queda en el equipo" }, right: false },
    ],
    why: {
      en: "The limit is on the team, not on what you own. It is still yours, and to use it you first leave another strong one in the PC. What counts is the Pokémon as it is now, not its last evolution.",
      es: "El límite es del equipo, no de lo que tienes. Sigue siendo tuyo, y para usarlo dejas antes otro de los fuertes en el PC. Cuenta el Pokémon tal y como está ahora, no su última evolución.",
    },
    section: card("strong"),
  },
  {
    key: "level-cap",
    question: { en: "A Pokémon reaches the level cap of your next gym. What happens to the experience it would go on gaining?", es: "Un Pokémon llega al nivel máximo de tu próximo gimnasio. ¿Qué pasa con la experiencia que seguiría ganando?" },
    answers: [
      { text: { en: "It is kept and given when you win the badge", es: "Se guarda y la recibe al ganar la medalla" }, right: false },
      { text: { en: "It goes to the rest of the team", es: "Se reparte entre el resto del equipo" }, right: false },
      { text: { en: "It is lost", es: "Se pierde" }, right: true },
    ],
    why: {
      en: "At the cap a Pokémon gains no more experience and can't go up a level, even with a Rare Candy, until you win the badge.",
      es: "En el nivel máximo un Pokémon no gana más experiencia ni sube de nivel, ni siquiera con un Caramelo Raro, hasta que consigas la medalla.",
    },
    section: card("levels"),
  },
  {
    key: "gen-7",
    question: { en: "You look up what an official move or ability does. Which generation's games does the series follow?", es: "Buscas qué hace un movimiento o una habilidad oficial. ¿Los juegos de qué generación sigue la serie?" },
    answers: [
      { text: { en: "The seventh", es: "Los de la séptima" }, right: true },
      { text: { en: "The latest", es: "Los de la más reciente" }, right: false },
      { text: { en: "The one the Pokémon comes from", es: "Los de aquella de la que viene el Pokémon" }, right: false },
    ],
    why: {
      en: "Every battle follows generation 7, whatever generation a Pokémon, a move or an ability comes from. The game's own texts say what generation 7 does.",
      es: "Todos los combates siguen la séptima generación, venga de la que venga un Pokémon, un movimiento o una habilidad. Los textos del propio juego dicen lo que hace la séptima.",
    },
    section: card("moves"),
  },
  {
    key: "closing",
    question: { en: "A battle is going badly and you are about to lose a Pokémon. May you close the game?", es: "Un combate va mal y estás a punto de perder a un Pokémon. ¿Puedes cerrar el juego?" },
    answers: [
      { text: { en: "Yes, if no Pokémon has died yet", es: "Sí, si aún no ha muerto ningún Pokémon" }, right: false },
      { text: { en: "Yes, if you then repeat the same battle", es: "Sí, si después repites el mismo combate" }, right: false },
      { text: { en: "No, it is cheating", es: "No, es hacer trampa" }, right: true },
    ],
    why: {
      en: "Every battle you start, you finish, no excuses. Reloading or restarting to change something that already happened isn't allowed either.",
      es: "Todo combate que empieza se termina, sin excusas. Tampoco vale recargar ni reiniciar para cambiar algo que ya ha pasado.",
    },
    section: FAIR_PLAY,
  },
  {
    key: "calculator",
    question: { en: "When may you use a damage calculator?", es: "¿Cuándo puedes usar una calculadora de daño?" },
    answers: [
      { text: { en: "Only for the game's own fights, while you play the locke", es: "Solo para los combates del propio juego, mientras juegas el locke" }, right: true },
      { text: { en: "Never", es: "Nunca" }, right: false },
      { text: { en: "Also to build your tournament team, if you don't calculate against a rival's Pokémon", es: "También para preparar tu equipo del torneo, si no calculas contra los Pokémon de un rival" }, right: false },
    ],
    why: {
      en: "It is allowed while you play the locke, El Arma Definitiva included. For the league and the tournament it never is, not even to build your team without looking at any rival.",
      es: "Se puede usar mientras juegas el locke, incluida El Arma Definitiva. Para la liga y el torneo no vale nunca, ni siquiera para preparar tu equipo sin mirar a ningún rival.",
    },
    section: DURING_THE_RUN,
  },
  {
    key: "evs-ivs",
    question: { en: "Which of these may you change on a Pokémon?", es: "¿Qué puedes cambiarle a un Pokémon?" },
    answers: [
      { text: { en: "Its nature, with a mint", es: "La naturaleza, con una menta" }, right: true },
      { text: { en: "Its EVs, with an item", es: "Los EV, con un objeto" }, right: false },
      { text: { en: "Its IVs, with an item", es: "Los IV, con un objeto" }, right: false },
    ],
    why: {
      en: "EVs and IVs aren't changed by any means. The EVs a Pokémon earns by battling are normal, and mints are allowed.",
      es: "Los EV y los IV no se cambian por ningún medio. Los EV que un Pokémon gana combatiendo son normales, y las mentas sí se pueden usar.",
    },
    section: DURING_THE_RUN,
  },
  {
    key: "round-pc",
    question: {
      en: "You beat a gym with a league round, and then you hatch an egg. What do you do so that Pokémon can play the round?",
      es: "Ganas un gimnasio con ronda de liga y después abres un huevo. ¿Qué haces para que ese Pokémon pueda jugar la ronda?",
    },
    answers: [
      { text: { en: "Nothing special: the round is played with the PC you have that day", es: "Nada especial: la ronda se juega con el PC que tengas ese día" }, right: false },
      { text: { en: "Submit your PC again from the game's menu before you lock your team", es: "Volver a enviar tu PC desde el menú del juego antes de bloquear tu equipo" }, right: false },
      { text: { en: "Nothing helps: only what you had on beating the gym can play", es: "Nada sirve: solo puede jugar lo que tenías al ganar el gimnasio" }, right: true },
    ],
    why: {
      en: "The round is played with the PC you had on beating the gym, before choosing its reward, and it can't be changed afterwards. What you hatch, catch or evolve later counts from the next gym on.",
      es: "La ronda se juega con el PC que tenías al ganar el gimnasio, antes de elegir su recompensa, y ya no se puede cambiar. Lo que abras, captures o evoluciones después cuenta a partir del siguiente gimnasio.",
    },
    section: card("rounds"),
  },
  {
    key: "matchup",
    question: { en: "You have known all your league rivals since the series started. How may you prepare for the next one?", es: "Conoces a todos tus rivales de la liga desde que empezó la serie. ¿Cómo puedes prepararte para el próximo?" },
    answers: [
      { text: { en: "Playing practice games with both teams", es: "Jugando partidas de prueba con los dos equipos" }, right: false },
      { text: { en: "Calculating how much damage your moves do to theirs", es: "Calculando cuánto daño hacen tus movimientos a los suyos" }, right: false },
      { text: { en: "Looking at their PC on the site before picking your six", es: "Mirando su PC en la web antes de elegir a tus seis" }, right: true },
    ],
    why: {
      en: "Every PC is public and you pick your six already knowing your rival, but matchups against other players are neither calculated nor practised.",
      es: "Todos los PC son públicos y eliges a tus seis sabiendo ya quién es tu rival, pero los enfrentamientos contra otros jugadores no se calculan ni se practican.",
    },
    section: THE_LEAGUE,
  },
  {
    key: "rivals-pcs",
    question: { en: "What do the other players see of your PC?", es: "¿Qué ven los demás jugadores de tu PC?" },
    answers: [
      { text: { en: "Nothing until the tournament", es: "Nada hasta el torneo" }, right: false },
      { text: { en: "Your Pokémon with their ability, nature and moves, and your bag, but not their IVs or EVs", es: "Tus Pokémon con su habilidad, su naturaleza y sus movimientos, y tu mochila, pero no sus IV ni sus EV" }, right: true },
      { text: { en: "Everything, each Pokémon's IVs and EVs included", es: "Todo, incluidos los IV y los EV de cada Pokémon" }, right: false },
    ],
    why: {
      en: "Every player's PC is public: each Pokémon's ability, nature and moves, and the bag, where what they hold shows. Only its owner and the admins see its IVs and EVs. A league team stays hidden until both players have locked theirs.",
      es: "El PC de cada jugador es público: la habilidad, la naturaleza y los movimientos de cada Pokémon, y la mochila, donde aparece lo que llevan. Sus IV y sus EV solo los ven su dueño y los admins. Un equipo de liga no se ve hasta que los dos jugadores han bloqueado el suyo.",
    },
    section: RIVALS_PCS,
  },
  {
    key: "battle-tower",
    question: {
      en: "The Battle Tower and the gym leaders' rematches are in the Gran Hotel Luminalia. When may you play them?",
      es: "La Torre Batalla y las revanchas de los líderes están en el Gran Hotel Luminalia. ¿Cuándo puedes jugarlas?",
    },
    answers: [
      { text: { en: "Never: they are out of the series", es: "Nunca: quedan fuera de la serie" }, right: true },
      { text: { en: "Only after the credits", es: "Solo después de los créditos" }, right: false },
      { text: { en: "Only to train before El Arma Definitiva", es: "Solo para entrenar antes de El Arma Definitiva" }, right: false },
    ],
    why: {
      en: "They aren't played in the series, before or after the credits: the game doesn't let you in.",
      es: "En la serie no se juegan, ni antes ni después de los créditos: el juego no te deja entrar.",
    },
    section: card("shops"),
  },
  {
    key: "final-deaths",
    question: { en: "A Pokémon dies in one of El Arma Definitiva's 8 battles. What happens to it?", es: "Un Pokémon muere en uno de los 8 combates de El Arma Definitiva. ¿Qué pasa con él?" },
    answers: [
      { text: { en: "It comes back for your next try", es: "Vuelve para tu siguiente intento" }, right: false },
      { text: { en: "It stays dead for good, for the tournament too", es: "Sigue muerto para siempre, también para el torneo" }, right: false },
      { text: { en: "It stays dead for your next tries, but comes back for the tournament", es: "Sigue muerto en tus siguientes intentos, pero vuelve para el torneo" }, right: true },
    ],
    why: {
      en: "Those that die in the 8 battles come back for the tournament. One that dies outside them, training between tries, stays dead for the tournament too.",
      es: "Los que mueren en los 8 combates vuelven para el torneo. El que muere fuera de ellos, entrenando entre intentos, sigue muerto también para el torneo.",
    },
    section: card("credits"),
  },
  {
    key: "tournament-pc",
    question: { en: "You have beaten El Arma Definitiva. Which PC do you play the tournament with?", es: "Has superado El Arma Definitiva. ¿Con qué PC juegas el torneo?" },
    answers: [
      { text: { en: "The one the game sends by itself at the credits", es: "Con el que el juego envía solo en los créditos" }, right: false },
      { text: { en: "The last one you submit yourself from the game's menu", es: "Con el último que envías tú desde el menú del juego" }, right: true },
      { text: { en: "The one you have on the day of each match", es: "Con el que tengas el día de cada enfrentamiento" }, right: false },
    ],
    why: {
      en: "Submitting it is saying you are ready, and the tournament doesn't start until all of us have. What happens after you submit doesn't count unless you submit again.",
      es: "Enviarlo es decir que estás listo, y el torneo no empieza hasta que todos hayamos enviado el nuestro. Lo que pase después de enviarlo no cuenta si no lo vuelves a enviar.",
    },
    section: card("credits"),
  },
  {
    key: "winner",
    question: { en: "Who wins the series?", es: "¿Quién gana la serie?" },
    answers: [
      { text: { en: "Whoever wins the tournament", es: "Quien gane el torneo" }, right: false },
      { text: { en: "Whoever finishes with the fewest deaths", es: "Quien termine con menos muertes" }, right: false },
      { text: { en: "Whoever has the most points after the tournament", es: "Quien tenga más puntos después del torneo" }, right: true },
    ],
    why: {
      en: "Your run, the league and the tournament all give points. The tournament adds to them and isn't a separate title.",
      es: "Tu partida, la liga y el torneo dan puntos. El torneo se suma a ellos y no es un título aparte.",
    },
    section: card("points"),
  },
];

const BASE_EXAMS: Record<number, BaseQuestion[]> = { 2: SERIES_2 };

export function baseExamOf(series: number): BaseQuestion[] {
  return BASE_EXAMS[series] ?? [];
}
