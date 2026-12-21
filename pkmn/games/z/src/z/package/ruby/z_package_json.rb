module ZPackageJSON
  class ParseError < StandardError
  end

  UNESCAPES = { "\"" => "\"", "\\" => "\\", "/" => "/", "n" => "\n", "r" => "\r", "t" => "\t", "b" => "\b", "f" => "\f" }
  NUMBER = /\A-?\d+(\.\d+)?([eE][+-]?\d+)?/

  ESCAPES = { "\"" => "\\\"", "\\" => "\\\\", "\n" => "\\n", "\r" => "\\r", "\t" => "\\t", "\b" => "\\b", "\f" => "\\f" }

  SPECIAL = /[\x00-\x1f"\\]/
  HIGH_BYTE = /[\x80-\xff]/n
  CHARACTER = /[\x00-\x7f]|[\xc2-\xdf][\x80-\xbf]|\xe0[\xa0-\xbf][\x80-\xbf]|[\xe1-\xec\xee\xef][\x80-\xbf]{2}|\xed[\x80-\x9f][\x80-\xbf]|\xf0[\x90-\xbf][\x80-\xbf]{2}|[\xf1-\xf3][\x80-\xbf]{3}|\xf4[\x80-\x8f][\x80-\xbf]{2}|[\x80-\xff]/n

  BLANKS = [0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20, 0xa0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006,
            0x2007, 0x2008, 0x2009, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000, 0xfeff]

  def self.utf8(text)
    return text unless text =~ HIGH_BYTE
    text.scan(CHARACTER).map { |found| found.size == 1 ? [found[0]].pack("U") : found }.join
  end

  def self.trimmed(text)
    codes = utf8(text.to_s).unpack("U*")
    codes.shift while !codes.empty? && BLANKS.include?(codes.first)
    codes.pop while !codes.empty? && BLANKS.include?(codes.last)
    codes
  end

  def self.encode(value)
    out = ""
    put(out, value)
    out
  end

  def self.put(out, value)
    case value
    when nil then out << "null"
    when true then out << "true"
    when false then out << "false"
    when Integer then out << value.to_s
    when Float then out << (value.finite? ? value.to_s : "null")
    when String then put_string(out, value)
    when Symbol then put_string(out, value.to_s)
    when Array then put_array(out, value)
    when Hash then put_hash(out, value)
    else raise ArgumentError, "cannot encode #{value.class}"
    end
  end

  def self.put_array(out, list)
    out << "["
    first = true
    list.each do |item|
      out << "," unless first
      first = false
      put(out, item)
    end
    out << "]"
  end

  def self.put_hash(out, hash)
    out << "{"
    first = true
    hash.each do |key, item|
      out << "," unless first
      first = false
      put_string(out, key.to_s)
      out << ":"
      put(out, item)
    end
    out << "}"
  end

  def self.encode_string(text)
    put_string("", text)
  end

  def self.put_string(out, text)
    text = utf8(text)
    out << "\""
    out << (text =~ SPECIAL ? text.gsub(SPECIAL) { |char| ESCAPES[char] || sprintf("\\u%04x", char[0]) } : text)
    out << "\""
  end

  def self.decode(text)
    parser = Parser.new(text)
    value = parser.value
    parser.finish
    value
  end

  class Parser
    def initialize(text)
      @text = text
      @pos = 0
    end

    def finish
      skip_space
      raise ParseError, "trailing data at #{@pos}" if @pos < @text.length
    end

    def value
      skip_space
      char = peek
      case char
      when "{" then object
      when "[" then array
      when "\"" then string
      when "t" then literal("true", true)
      when "f" then literal("false", false)
      when "n" then literal("null", nil)
      when nil then raise ParseError, "unexpected end"
      else number
      end
    end

    def peek
      @pos < @text.length ? @text[@pos, 1] : nil
    end

    def expect(char)
      skip_space
      raise ParseError, "expected #{char} at #{@pos}" unless peek == char
      @pos += 1
    end

    def skip_space
      @pos += 1 while @pos < @text.length && " \t\r\n".include?(@text[@pos, 1])
    end

    def literal(word, result)
      raise ParseError, "bad literal at #{@pos}" unless @text[@pos, word.length] == word
      @pos += word.length
      result
    end

    def number
      match = NUMBER.match(@text[@pos, @text.length - @pos])
      raise ParseError, "bad value at #{@pos}" unless match
      @pos += match[0].length
      match[1] || match[2] ? match[0].to_f : match[0].to_i
    end

    def object
      @pos += 1
      result = {}
      skip_space
      if peek == "}"
        @pos += 1
        return result
      end
      loop do
        skip_space
        key = string
        expect(":")
        result[key] = value
        skip_space
        char = peek
        @pos += 1
        return result if char == "}"
        raise ParseError, "expected , or } at #{@pos - 1}" unless char == ","
      end
    end

    def array
      @pos += 1
      result = []
      skip_space
      if peek == "]"
        @pos += 1
        return result
      end
      loop do
        result << value
        skip_space
        char = peek
        @pos += 1
        return result if char == "]"
        raise ParseError, "expected , or ] at #{@pos - 1}" unless char == ","
      end
    end

    def string
      raise ParseError, "expected string at #{@pos}" unless peek == "\""
      @pos += 1
      out = ""
      loop do
        char = peek
        raise ParseError, "unterminated string" if char.nil?
        @pos += 1
        return out if char == "\""
        if char != "\\"
          out << char
          next
        end
        escape = peek
        @pos += 1
        if escape == "u"
          out << [codepoint].pack("U")
        elsif UNESCAPES[escape]
          out << UNESCAPES[escape]
        else
          raise ParseError, "bad escape at #{@pos - 1}"
        end
      end
    end

    def codepoint
      high = hex4
      return high unless high >= 0xD800 && high <= 0xDBFF && @text[@pos, 2] == "\\u"
      @pos += 2
      low = hex4
      0x10000 + ((high - 0xD800) << 10) + (low - 0xDC00)
    end

    def hex4
      digits = @text[@pos, 4]
      raise ParseError, "bad \\u escape at #{@pos}" unless digits =~ /\A[0-9a-fA-F]{4}\z/
      @pos += 4
      digits.hex
    end
  end
end
