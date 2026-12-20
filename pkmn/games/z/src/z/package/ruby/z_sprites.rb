module ZSprites
  CHARACTERS = "Graphics/Characters/"
  OFFICIAL = "official_"
  SPECIES_CHARACTER = /\AGraphics[\/\\]Characters[\/\\](\d{3})(s?)(?:_0)?(?:\.png)?\z/i

  @characters = {}

  def self.install
    install_hooks
    ZPackage.log("official looks ready: #{official_count} overworld sprites")
  end

  def self.official_count
    Dir.glob(CHARACTERS + OFFICIAL + "*.png").size
  rescue StandardError
    0
  end

  def self.character(path)
    return path unless path.is_a?(String)
    return @characters[path] if @characters.key?(path)
    match = SPECIES_CHARACTER.match(path)
    own = match && pbResolveBitmap(CHARACTERS + OFFICIAL + match[1] + match[2])
    @characters[path] = own ? CHARACTERS + OFFICIAL + match[1] + match[2] : path
  end

  def self.install_hooks
    meta = class << BitmapCache; self; end
    meta.send(:alias_method, :z_sprites_load_bitmap, :load_bitmap)
    meta.send(:define_method, :load_bitmap) do |*args|
      args[0] = ZSprites.character(args[0])
      z_sprites_load_bitmap(*args)
    end
  end
end
