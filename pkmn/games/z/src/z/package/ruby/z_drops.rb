module ZDrops
  INGREDIENTS = ["GUIJARRO", "PELAJEFINO", "MADERA", "PLUMASUAVE", "BRASACANDENTE", "POLVOBRILLANTE", "ROCIOMATINAL",
                 "POKETOXINA", "AGUAVITAL", "MUSGOAROMATICO", "VIRUTASFERREAS", "POLVODEHUESO", "EXTRACTOSOMBRIO",
                 "ECTOPLASMA", "ESQUIRLASFRIAS", "FIBRAELASTICA", "GRAVASECA", "FLUIDOONIRICO", "MINERALEXTRANO",
                 "AZUCARMELOSO", "ESCAMADURA", "GENMISTERIOSO"]
  NOTHING = 0

  @ingredients = {}

  def self.install
    INGREDIENTS.each { |name| @ingredients[ZOfficial.constant(PBItems, name)] = true }
    install_hooks
    ZPackage.log("wild drops ready: #{@ingredients.size} ingredients and ordinary berries")
  end

  def self.berry?(item)
    pbIsBerry?(item) && !ZShops.competitive[item] && !ZRandom.banned_item?(item)
  end

  def self.allowed?(item)
    item.is_a?(Integer) && item > 0 && (@ingredients[item] == true || berry?(item))
  end

  def self.held(items)
    items.map { |item| allowed?(item) ? item : NOTHING }
  end

  def self.install_hooks
    PokeBattle_Pokemon.class_eval do
      alias_method :z_drops_wild_hold_items, :wildHoldItems
      def wildHoldItems
        return z_drops_wild_hold_items unless ZPackage.applied?
        ZDrops.held(wildHoldItems_random)
      end
    end
  end
end
