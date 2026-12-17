module ZMoveText
  LINE = 32

  @fitting = false

  def self.install
    install_hooks
    ZPackage.log("move and ability descriptions fitted to their box")
  end

  def self.fitting?
    @fitting
  end

  def self.fitting
    before = @fitting
    @fitting = true
    begin
      yield
    ensure
      @fitting = before
    end
  end

  def self.lines(chunks)
    chunks.empty? ? 0 : chunks.map { |chunk| chunk[2] }.max / LINE + 1
  end

  def self.draw(bitmap, x, y, width, lines, text, base, shadow)
    height = lines * LINE
    chunks = getLineBrokenChunks(bitmap, text, width, nil, true)
    return renderLineBrokenChunksWithShadow(bitmap, x, y, chunks, height, base, shadow) if lines(chunks) <= lines
    name = bitmap.font.name
    size = bitmap.font.size
    begin
      pbSetSmallFont(bitmap)
      chunks = getLineBrokenChunks(bitmap, text, width, nil, true)
      step = [height / lines(chunks), LINE].min
      chunks.each do |chunk|
        chunk[2] = chunk[2] / LINE * step
        chunk[4] = step
      end
      renderLineBrokenChunksWithShadow(bitmap, x, y, chunks, height, base, shadow)
    ensure
      bitmap.font.name = name
      bitmap.font.size = size
    end
  end

  def self.install_hooks
    PokemonSummaryScene.class_eval do
      alias_method :z_move_text_draw_selected_move, :drawSelectedMove
      def drawSelectedMove(*args)
        ZMoveText.fitting { z_move_text_draw_selected_move(*args) }
      end
    end
    PokemonSummaryScene.class_eval do
      alias_method :z_move_text_draw_page_three, :drawPageThree
      def drawPageThree(*args)
        ZMoveText.fitting { z_move_text_draw_page_three(*args) }
      end
    end
    MoveRelearnerScene.class_eval do
      alias_method :z_move_text_draw_move_list, :pbDrawMoveList
      def pbDrawMoveList(*args)
        ZMoveText.fitting { z_move_text_draw_move_list(*args) }
      end
    end
    [PokemonSummaryScene, MoveRelearnerScene].each do |scene|
      scene.class_eval do
        def drawTextEx(bitmap, x, y, width, lines, text, base, shadow)
          return super unless ZMoveText.fitting?
          ZMoveText.draw(bitmap, x, y, width, lines, text, base, shadow)
        end
      end
    end
  end
end
