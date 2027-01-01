import type { Lang } from "./i18n.js";

export type PackageChanges = { version: number; date: string; changes: Record<Lang, readonly string[]> };

export const Z_CHANGELOG: readonly PackageChanges[] = [
  {
    version: 26,
    date: "2027-01-01",
    changes: {
      en: [
        "Before the story makes you lose trainers for good, the game tells you which ones you haven't beaten and how many points they are worth, and lets you go back. It happens in Bosque Ladera, Hospicio Caduco, Palacio Luminalia, Ciudad Yantra and El Arma Definitiva.",
        "The points left told at each gym no longer count those trainers once they are lost.",
      ],
      es: [
        "Antes de que la historia te haga perder entrenadores para siempre, el juego te dice cuáles te quedan por ganar y cuántos puntos valen, y te deja volver. Pasa en el Bosque Ladera, el Hospicio Caduco, el Palacio Luminalia, Ciudad Yantra y El Arma Definitiva.",
        "Los puntos que te quedan, los que te dicen al entrar en cada gimnasio, ya no cuentan a esos entrenadores cuando los has perdido.",
      ],
    },
  },
  {
    version: 25,
    date: "2027-01-01",
    changes: {
      en: ["The coupon draw of Ciudad Luminalia - Oeste always gives you a prize, a random item, and only once. Your Pokémon's IDs no longer matter."],
      es: ["El sorteo de cupones de Ciudad Luminalia - Oeste siempre te da un premio, un objeto aleatorio, y solo una vez. Ya no importa el ID de tus Pokémon."],
    },
  },
  {
    version: 24,
    date: "2027-01-01",
    changes: {
      en: ["Café Soleil, Café Can Can and Café Galanes, in Ciudad Luminalia, each sell you only one crêpe."],
      es: ["El Café Soleil, el Café Can Can y el Café Galanes, en Ciudad Luminalia, solo te venden una crêpe cada uno."],
    },
  },
  {
    version: 23,
    date: "2027-01-01",
    changes: {
      en: ["Gym 6's doors stay open after you win Belladona's badge, with no trainers to fight, so you can still go in for the capture."],
      es: ["Las puertas del gimnasio 6 siguen abiertas tras ganar la medalla de Belladona, sin entrenadores con los que combatir, así que aún puedes entrar a por la captura."],
    },
  },
  {
    version: 22,
    date: "2027-01-01",
    changes: {
      en: [
        "Pokémon you fight once at a fixed spot, such as the one in Restaurante Le Chonk's side room, are extra captures: they never use up the map's, and you can catch them even if it is used up.",
        "The wild Pokémon that burst into Restaurante Le Chonk can't be caught and don't use up its capture.",
      ],
      es: [
        "Los Pokémon con los que luchas una sola vez en un sitio fijo, como el de la sala lateral del Restaurante Le Chonk, son capturas extra: no gastan la del mapa y puedes atraparlos aunque ya esté gastada.",
        "Los Pokémon salvajes que se cuelan en el Restaurante Le Chonk no se pueden atrapar ni gastan su captura.",
      ],
    },
  },
  {
    version: 21,
    date: "2027-01-01",
    changes: {
      en: [
        "There are 250 new TMs, TM109 to TM358. Finding a TM gives you one you don't have, even with the first 108 in your bag.",
        "A TM ball no longer gives another item when you are missing only a few TMs.",
        "A TM given by an admin never erases the move of one you have.",
        "Dead Pokémon are drawn grey in the party, the PC and their summary.",
      ],
      es: [
        "Hay 250 MT nuevas, de la MT109 a la MT358. Al encontrar una MT te toca una que no tienes, aunque ya lleves las 108 primeras.",
        "Una ball de MT ya no da otro objeto cuando te faltan pocas MT.",
        "Una MT que te da un admin nunca borra el movimiento de una que ya tienes.",
        "Los Pokémon muertos se ven en gris en el equipo, en el PC y en sus datos.",
      ],
    },
  },
  {
    version: 20,
    date: "2026-12-31",
    changes: {
      en: ["From 6 badges, trainers' moves are random and trainers choose them better."],
      es: ["A partir de 6 medallas, los movimientos de los entrenadores son aleatorios y los eligen mejor."],
    },
  },
  {
    version: 19,
    date: "2026-12-31",
    changes: {
      en: ["Fight replays show your Pokémon's abilities."],
      es: ["Las repeticiones de los combates muestran las habilidades de tus Pokémon."],
    },
  },
  {
    version: 18,
    date: "2026-12-31",
    changes: {
      en: ["The four EV trainers are closed.", "Alolan Dugtrio, Sky Shaymin and Therian Landorus have their official look."],
      es: ["Los cuatro entrenadores de EV están cerrados.", "Dugtrio de Alola, Shaymin Cielo y Landorus Tótem tienen su aspecto oficial."],
    },
  },
  {
    version: 17,
    date: "2026-12-30",
    changes: {
      en: ["Pokémon given by characters and revived from fossils show in the feed."],
      es: ["Los Pokémon que dan los personajes y los de los fósiles salen en el feed."],
    },
  },
  {
    version: 16,
    date: "2026-12-29",
    changes: {
      en: ["The Punzasfera is out of the series. If you had one, the game takes it and tells you."],
      es: ["La Punzasfera queda fuera de la serie. Si tenías una, el juego te la quita y te avisa."],
    },
  },
  {
    version: 15,
    date: "2026-12-29",
    changes: {
      en: ["Gifts and fossils never give a family you have already had, unless you lost it."],
      es: ["Los regalos y los fósiles nunca dan una familia que ya hayas tenido, salvo si la perdiste."],
    },
  },
  {
    version: 14,
    date: "2026-12-28",
    changes: {
      en: ["The selected move has a white border in battle."],
      es: ["El movimiento seleccionado tiene un borde blanco en combate."],
    },
  },
  {
    version: 13,
    date: "2026-12-26",
    changes: {
      en: ["The Nudillo Púas is out of the series. If you had one, the game takes it and tells you."],
      es: ["El Nudillo Púas queda fuera de la serie. Si tenías uno, el juego te lo quita y te avisa."],
    },
  },
  {
    version: 12,
    date: "2026-12-26",
    changes: {
      en: ["Small Pumpkaboo and Gourgeist reach the site as their own size."],
      es: ["Pumpkaboo y Gourgeist pequeños llegan a la web con su tamaño."],
    },
  },
  {
    version: 11,
    date: "2026-12-24",
    changes: {
      en: ["Trades never give a family you have already had, unless you lost it."],
      es: ["Los intercambios nunca dan una familia que ya hayas tenido, salvo si la perdiste."],
    },
  },
  {
    version: 10,
    date: "2026-12-24",
    changes: {
      en: ["Pokémon that needed a certain move to evolve now evolve by level.", "Crafting messages and menus are fixed."],
      es: ["Los Pokémon que necesitaban un movimiento para evolucionar ahora evolucionan por nivel.", "Corregidos los mensajes y menús del crafteo."],
    },
  },
  {
    version: 9,
    date: "2026-12-24",
    changes: {
      en: ["Trainers use only official moves from generations 1 to 7.", "The Caduco status is gone."],
      es: ["Los entrenadores solo usan movimientos oficiales de las generaciones 1 a 7.", "Desaparece el estado Caduco."],
    },
  },
  {
    version: 8,
    date: "2026-12-23",
    changes: {
      en: ["Your trades show in the feed."],
      es: ["Tus intercambios salen en el feed."],
    },
  },
  {
    version: 7,
    date: "2026-12-23",
    changes: {
      en: ["The points left leave out the fights where no death counts.", "After you miss a wild shiny, the odds go back to what they were."],
      es: ["Los puntos que te quedan no cuentan los combates en los que no cuentan las muertes.", "Si se te escapa un shiny salvaje, la probabilidad vuelve a la que tenías."],
    },
  },
  {
    version: 6,
    date: "2026-12-22",
    changes: {
      en: ["Every fight is recorded, and leaders beaten and blackouts show in the feed."],
      es: ["Se graban todos los combates, y los líderes vencidos y las derrotas salen en el feed."],
    },
  },
  {
    version: 5,
    date: "2026-12-22",
    changes: {
      en: ["Tolej's cat, Sully, can follow him around."],
      es: ["Sully, el gato de Tolej, puede acompañarlo."],
    },
  },
  {
    version: 4,
    date: "2026-12-22",
    changes: {
      en: ["An admin can give you an egg like a gym's."],
      es: ["Un admin puede darte un huevo como los de los gimnasios."],
    },
  },
  {
    version: 3,
    date: "2026-12-22",
    changes: {
      en: ["Eggs never repeat a family you have had, unless you lost it, and hatches show in the feed."],
      es: ["Los huevos nunca repiten una familia que hayas tenido, salvo si la perdiste, y las eclosiones salen en el feed."],
    },
  },
  {
    version: 2,
    date: "2026-12-22",
    changes: {
      en: ["Items given by characters are random after Ciudad Grisalla."],
      es: ["Los objetos que dan los personajes son aleatorios después de Ciudad Grisalla."],
    },
  },
  {
    version: 1,
    date: "2026-12-21",
    changes: { en: ["The first version of the series."], es: ["La primera versión de la serie."] },
  },
];
