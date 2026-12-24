module ZMenus
  REMEMBER = /\ARecordar mov/
  SHOW_CHOICES = 102
  NO_CANCEL = 0
  CANCEL_BRANCH = 5

  def self.install
    install_hooks
    ZPackage.log("move assistants' menus close with the cancel key")
  end

  def self.kept_open?(command)
    command.code == SHOW_CHOICES && command.parameters[1] == NO_CANCEL && command.parameters[0][0].to_s =~ REMEMBER
  end

  def self.event_list(list)
    return list unless ZPackage.applied? && list.is_a?(Array) && list.any? { |command| kept_open?(command) }
    list.map do |command|
      next command unless kept_open?(command)
      RPG::EventCommand.new(SHOW_CHOICES, command.indent, [command.parameters[0], CANCEL_BRANCH])
    end
  end

  def self.install_hooks
    Interpreter.class_eval do
      alias_method :z_menus_setup, :setup
      def setup(list, event_id, map_id = nil)
        z_menus_setup(ZMenus.event_list(list), event_id, map_id)
      end
    end
  end
end
