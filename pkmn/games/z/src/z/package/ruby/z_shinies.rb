module ZShinies
  WILD = "wild"
  EGG = "egg"
  SCALE = 65536
  HALF = 0xFFFF
  CHAIN = "shinyEggChain"
  CAP = "shinyCap"
  RELEASE_REFUSED = "No puedes soltar un Pokémon shiny."
  EGG_GOT = "¡{1} ha recibido un huevo!"
  EGG_TEXT = "Huevo de un Pokémon shiny."

  def self.install
    install_hooks
    ZPackage.log("shinies ready: wild #{setting(WILD, 'Base')}, egg #{setting(EGG, 'Base')} in #{SCALE}, " \
                 "chain #{ZPackage.settings[CHAIN]}, cap #{ZPackage.settings[CAP]}")
  end

  def self.on?
    ZPackage.applied? && !$Trainer.nil?
  end

  def self.setting(kind, name)
    ZPackage.settings["#{kind}Shiny#{name}"]
  end

  def self.count
    $PokemonGlobal.z_shinies || 0
  end

  def self.capped?
    cap = ZPackage.settings[CAP]
    cap.is_a?(Integer) && count >= cap
  end

  def self.drought(kind)
    return $PokemonGlobal.z_egg_drought || 0 if kind == EGG
    [$Trainer.numbadges - ($PokemonGlobal.z_shiny_badges || 0), 0].max
  end

  def self.threshold(kind, dry = drought(kind))
    base = setting(kind, "Base").to_i
    return base unless setting(kind, "RiseOn") == true
    [base + setting(kind, "Rise").to_i * dry, [setting(kind, "Max").to_i, base].max].min
  end

  def self.value(pokemon)
    mixed = pokemon.personalID ^ pokemon.trainerID
    (mixed & HALF) ^ ((mixed >> 16) & HALF)
  end

  def self.roll(pokemon, kind)
    pokemon.shinyflag = !capped? && value(pokemon) < threshold(kind)
  end

  def self.wild_created(pokemon)
    return unless on? && capped? && pokemon.is_a?(PokeBattle_Pokemon) && pokemon.shinyflag
    pokemon.shinyflag = false
    ZPackage.log("wild #{species_name(pokemon)} made plain: #{count} shinies held, the cap")
  end

  def self.created(pokemon)
    roll(pokemon, WILD) if on? && !ZDraw.loading_trainer?
  end

  def self.species_name(pokemon)
    getConstantName(PBSpecies, pokemon.species)
  rescue Exception
    pokemon.species.to_s
  end

  def self.got(pokemon, hatched = false, another = false)
    return unless on? && pokemon.is_a?(PokeBattle_Pokemon) && !pokemon.isEgg?
    return if pokemon.z_shiny_counted || !pokemon.isShiny?
    pokemon.z_shiny_counted = true
    $PokemonGlobal.z_shinies = count + 1
    reset_odds
    ZPackage.log("shiny #{count}: #{species_name(pokemon)} on map #{$game_map ? $game_map.map_id : 0}, " \
                 "odds back to wild #{threshold(WILD)} and egg #{threshold(EGG)}")
    ZSync.shiny(pokemon, hatched, another)
    ZAutosave.event(ZAutosave::SHINY)
  end

  def self.reset_odds
    $PokemonGlobal.z_shiny_badges = $Trainer.numbadges
    $PokemonGlobal.z_egg_drought = 0
  end

  def self.missed(encounter, caught)
    return unless on? && encounter
    lost = encounter.find { |pokemon, _species, kind| kind == ZCaptures::SHINY && !pokemon.equal?(caught) }
    return unless lost
    reset_odds
    ZPackage.log("shiny #{ZCaptures.species_name(lost[1])} not caught on map #{ZCaptures.map_id}, " \
                 "odds back to wild #{threshold(WILD)} and egg #{threshold(EGG)}")
  end

  def self.party_update
    return unless on?
    $Trainer.party.each { |pokemon| got(pokemon) if pokemon }
  end

  def self.hatching(pokemon)
    return unless on?
    limit = capped? ? "the cap, #{count} shinies held" : threshold(EGG)
    roll(pokemon, EGG)
    ZPackage.log("egg of #{species_name(pokemon)} rolled at #{limit}: #{pokemon.isShiny? ? 'shiny' : 'not shiny'}")
  end

  def self.hatched(pokemon)
    return unless on?
    unless pokemon.isShiny?
      $PokemonGlobal.z_egg_drought = drought(EGG) + 1
      return
    end
    got(pokemon, true, ZPackage.settings[CHAIN] == true)
    if ZPackage.settings[CHAIN] != true
      ZPackage.log("no egg for the shiny hatch: the chain is off")
    else
      $PokemonGlobal.z_shiny_eggs_owed = owed + 1
      ZPackage.log("egg owed for the shiny hatch: #{owed} owed")
    end
  end

  def self.owed
    $PokemonGlobal.z_shiny_eggs_owed || 0
  end

  def self.given
    $PokemonGlobal.z_shiny_eggs_given || 0
  end

  def self.egg_pick(index)
    ZFallen.draw(ZDraw.badges, [ZDraw::SHINY_EGG, index])
  end

  def self.map_update
    return unless on? && owed > 0 && !ZNuzlocke.in_prison? && !$game_temp.in_battle && ZNuzlocke.map_idle?
    return unless ZRewards.room_for_egg?
    give_egg
  end

  def self.give_egg
    index = given
    pick = egg_pick(index)
    $PokemonGlobal.z_shiny_eggs_owed = owed - 1
    unless pick
      ZPackage.log("no egg for the shiny hatch: no species left from 0 to the window's highest")
      return
    end
    egg = ZRewards.make_egg(*pick)
    Kernel.pbMessage(_INTL(EGG_GOT, $Trainer.name))
    ZRewards.generate_egg(egg, _INTL(EGG_TEXT))
    $PokemonGlobal.z_shiny_eggs_given = index + 1
    ZPackage.log("egg #{index + 1} for a shiny hatch given: #{species_name(egg)} form #{egg.form}")
    ZAutosave.event(ZAutosave::EGG)
  end

  def self.kept?(pokemon)
    on? && pokemon.is_a?(PokeBattle_Pokemon) && !pokemon.isEgg? && pokemon.isShiny?
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_shinies, :z_shiny_badges, :z_egg_drought,
                               :z_shiny_eggs_owed, :z_shiny_eggs_given)
    PokeBattle_Pokemon.class_eval do
      attr_accessor :z_shiny_counted

      alias_method :z_shinies_initialize, :initialize
      def initialize(species, level, player = nil, withMoves = true)
        z_shinies_initialize(species, level, player, withMoves)
        ZShinies.created(self)
      end
    end
    Object.class_eval do
      alias_method :z_shinies_hatch, :pbHatch
      def pbHatch(pokemon)
        ZShinies.hatching(pokemon)
        z_shinies_hatch(pokemon)
        ZShinies.hatched(pokemon)
      end
      private :pbHatch, :z_shinies_hatch
    end
    PokemonStorage.class_eval do
      alias_method :z_shinies_store_caught, :pbStoreCaught
      def pbStoreCaught(pkmn)
        box = z_shinies_store_caught(pkmn)
        ZShinies.got(pkmn) if box.is_a?(Integer) && box >= 0 && equal?($PokemonStorage)
        box
      end
    end
    PokemonStorageScreen.class_eval do
      alias_method :z_shinies_release, :pbRelease
      def pbRelease(selected, heldpoke)
        pokemon = heldpoke || @storage[selected[0], selected[1]]
        if ZShinies.kept?(pokemon)
          ZPackage.log("release of shiny #{ZShinies.species_name(pokemon)} refused")
          pbDisplay(_INTL(ZShinies::RELEASE_REFUSED))
          return false
        end
        z_shinies_release(selected, heldpoke)
      end
    end
    Events.onWildPokemonCreate += proc { |_sender, e| ZShinies.wild_created(e[0]) }
    Events.onMapUpdate += proc { |_sender, _e| ZShinies.map_update }
  end
end
