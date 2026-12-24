module ZFallen
  EGG_GOT = "¡{1} ha recibido un huevo!"
  EGG_TEXT = "Huevo de una familia que habías perdido."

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
    lost = {}
    fallen.each_key do |species|
      family = ZCaptures.family(species)
      family.each { |member| lost[member] = true } unless family.any? { |member| held[member] }
    end
    lost
  end

  def self.unhatched
    found = []
    each_own do |pokemon|
      next unless pokemon.isEgg?
      found.push(pokemon.species)
      (pokemon.z_next_eggs || []).each { |species, _form| found.push(species) }
    end
    owed.each { |eggs| eggs.each { |species, _form| found.push(species) } }
    found.uniq
  end

  def self.owned
    (1..PBSpecies.maxValue).select { |species| $Trainer.owned[species] }
  end

  def self.families(list)
    found = {}
    list.each do |species|
      ZCaptures.family(species).each { |member| found[member] = true } unless found[species]
    end
    found
  end

  def self.had
    lost = species
    families(owned.concat(unhatched)).reject { |member, _had| lost[member] }
  end

  def self.draw(badges, parts, left_out = [])
    lost = species
    drawn = left_out.dup.concat(unhatched)
    had = families(owned.concat(drawn))
    eggs = []
    loop do
      forms = ZDraw.egg_forms(badges, had, lost).reject { |member, _forms| drawn.include?(member) }
      break if forms.empty?
      key = eggs.empty? ? parts : ZDraw.extend_parts(parts, ZDraw::FALLEN_EGG, eggs.size - 1)
      eggs.push(ZDraw.pick_from(forms.keys.sort, forms, key))
      last = eggs.last[0]
      break unless lost[last]
      drawn.push(last)
      family = ZCaptures.family(last)
      lost = lost.reject { |member, _lost| family.include?(member) }
    end
    eggs.empty? ? nil : [eggs[0][0], eggs[0][1], eggs[1..-1]]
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
    ZRewards.generate_egg(egg, _INTL(EGG_TEXT))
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
