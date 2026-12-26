module ZRemoved
  QUIET_UPDATES = 10
  NOTICE = "%s ya no forma parte de la Randomlocke: se ha retirado de tu partida (%d)."

  @items = []
  @game = nil
  @quiet = 0

  def self.install
    @items = ZRandom::REMOVED_ITEMS.map { |name| ZOfficial.constant(PBItems, name) }
    ZPackage.log("removed items ready: #{ZRandom::REMOVED_ITEMS.join(', ')}")
  end

  def self.take_stored(store, item)
    return 0 unless store
    count = store.pbQuantity(item)
    store.pbDeleteItem(item, count) if count > 0
    count
  end

  def self.take_held(item)
    holders = ZSync.all_pokemon.select { |pokemon| pokemon.item == item }
    holders.each { |pokemon| pokemon.setItem(0) }
    holders.size
  end

  def self.take(item)
    bag = take_stored($PokemonBag, item)
    storage = take_stored($PokemonGlobal.pcItemStorage, item)
    held = take_held(item)
    ZPackage.log("removed #{ZSync.constant(PBItems, item)}: #{bag} in the bag, #{storage} in the PC, #{held} held")
    bag + storage + held
  end

  def self.update
    return if @game.equal?($PokemonGlobal) || !ZPackage.applied?
    return @quiet = 0 unless ZNuzlocke.map_idle? && !$game_temp.in_battle
    @quiet += 1
    return if @quiet < QUIET_UPDATES
    @quiet = 0
    @game = $PokemonGlobal
    taken = @items.map { |item| [item, take(item)] }.select { |_item, count| count > 0 }
    return if taken.empty?
    ZAutosave.event(ZAutosave::REMOVED)
    taken.each { |item, count| Kernel.pbMessage(sprintf(NOTICE, PBItems.getName(item), count)) }
  rescue StandardError => error
    ZPackage.log_exception("removed items", error)
  end
end
