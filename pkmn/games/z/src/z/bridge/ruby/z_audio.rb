module ZBridge
  AUDIO_FILE = __FILE__
  VOLUME_RANGE = 0..100

  @volume_hooks = false

  def self.launch_volume(name)
    value = @launch.is_a?(Hash) ? @launch[name] : nil
    value.is_a?(Integer) && VOLUME_RANGE.include?(value) ? value : nil
  end

  def self.music_volume
    launch_volume("music")
  end

  def self.sound_volume
    launch_volume("sound")
  end

  def self.install_volume_hooks
    return if @volume_hooks
    @volume_hooks = true
    return if music_volume.nil? && sound_volume.nil?
    hook("PokemonSystem volumes (music #{music_volume.inspect}, sound #{sound_volume.inspect})") do
      PokemonSystem.class_eval do
        alias_method :z_bridge_bgmvolume, :bgmvolume
        def bgmvolume
          ZBridge.music_volume || z_bridge_bgmvolume
        end
        alias_method :z_bridge_sevolume, :sevolume
        def sevolume
          ZBridge.sound_volume || z_bridge_sevolume
        end
      end
    end
  end
end
