# Sets site.asset_version automatically: a short hash of every file in assets/css/ and assets/js/.
# Layouts append it to CSS/JS links (main.css?v=...), so the links change whenever one of those
# files changes and browsers fetch the new file instead of a cached one.
require "digest"

module AssetVersion
  class Generator < Jekyll::Generator
    priority :highest

    def generate(site)
      files = Dir.glob(File.join(site.source, "assets", "{css,js}", "**", "*")).select { |f| File.file?(f) }.sort
      digest = Digest::MD5.new
      files.each do |f|
        digest << f.sub(site.source, "") << File.binread(f)
      end
      site.config["asset_version"] = digest.hexdigest[0, 8]
    end
  end
end
