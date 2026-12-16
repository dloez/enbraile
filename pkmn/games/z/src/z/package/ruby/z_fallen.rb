module ZFallen
  EGG_GOT = "¡{1} ha recibido un huevo!"
  EGG_TEXT = "Huevo de una especie que habías perdido."

  def self.install
    install_hooks
    ZPackage.log("fallen ready: eggs draw fallen species, each with another egg")
  end

  def self.on?
    ZPackage.applied? && !$Trainer.nil?
  end

  def self.owed
    $PokemonGlobal.z_fallen_eggs ||= []
  end

  def self.each_own
    ZRewards.each_own { |pokemon| yield pokemon }
    lent = $game_variables[ZSync::PARTY_VARIABLE]
    (lent.is_a?(Array) ? lent : []).each { |pokemon| yield pokemon if pokemon.is_a?(PokeBattle_Pokemon) }
    ($PokemonGlobal.eggs || []).each { |egg| yield egg if egg }
  end

  def self.species
    fallen = {}
    held = {}
    each_own do |pokemon|
      if pokemon.isEgg?
        (pokemon.z_next_eggs || []).each { |species, _form| held[species] = true }
      end
      lost = !pokemon.isEgg? && ZNuzlocke.dead?(pokemon) && !pokemon.z_fight
      (lost ? fallen : held)[pokemon.species] = true
    end
    owed.each { |eggs| eggs.each { |species, _form| held[species] = true } }
    fallen.reject { |species, _lost| held[species] }
  end

  def self.draw(badges, parts, left_out = [])
    fallen = species
    forms = ZDraw.egg_forms(badges, fallen).reject { |species, _forms| left_out.include?(species) }
    return nil if forms.empty?
    species, form = ZDraw.pick_from(forms.keys.sort, forms, parts)
    [species, form, following(species, forms, parts, fallen)]
  end

  def self.following(species, forms, parts, fallen)
    eggs = []
    while fallen[species]
      drawn = species
      forms = forms.reject { |other, _forms| other == drawn }
      break if forms.empty?
      eggs.push(ZDraw.pick_from(forms.keys.sort, forms, ZDraw.extend_parts(parts, ZDraw::FALLEN_EGG, eggs.size)))
      species = eggs.last[0]
    end
    eggs
  end

  def self.hatched(pokemon)
    eggs = pokemon.z_next_eggs
    pokemon.z_next_eggs = nil
    return unless on? && eggs && !eggs.empty?
    owed.push(eggs)
    ZPackage.log("egg owed for #{ZShinies.species_name(pokemon)}, fallen when its egg was drawn: #{owed.size} owed")
  end

  def self.map_update
    return unless on? && !owed.empty? && !ZNuzlocke.in_prison? && !ZRewards.party_lent? &&
                  !$game_temp.in_battle && ZNuzlocke.map_idle?
    give_egg if ZRewards.room_for_egg?
  end

  def self.give_egg
    eggs = owed.shift
    species, form = eggs[0]
    egg = ZRewards.make_egg(species, form, eggs[1..-1])
    Kernel.pbMessage(_INTL(EGG_GOT, $Trainer.name))
    send(:pbGenerateEgg, egg, _INTL(EGG_TEXT))
    ZPackage.log("egg for a fallen species given: #{ZShinies.species_name(egg)} form #{egg.form}")
    ZAutosave.event(ZAutosave::EGG)
  end

  def self.install_hooks
    PokemonGlobalMetadata.send(:attr_accessor, :z_fallen_eggs)
    PokeBattle_Pokemon.send(:attr_accessor, :z_next_eggs)
    Object.class_eval do
      alias_method :z_fallen_hatch, :pbHatch
      def pbHatch(pokemon)
        z_fallen_hatch(pokemon)
        ZFallen.hatched(pokemon)
      end
      private :pbHatch, :z_fallen_hatch
    end
    Events.onMapUpdate += proc { |_sender, _e| ZFallen.map_update }
  end
end
