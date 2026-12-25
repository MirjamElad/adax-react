// Bundles app/index.js with Metro for both platforms and checks which files of
// the two libraries went in.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Metro = require('metro');

const LIBRARIES = ['adax-react/dist/index.js', 'adax-core/dist/index.js'];

const main = async () => {
  const config = await Metro.loadConfig({ config: path.join(__dirname, 'metro.config.js') });
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'adax-bundle-'));
  try {
    for (const platform of ['ios', 'android']) {
      const out = path.join(temp, `${platform}.js`);
      const { map } = await Metro.runBuild(config, {
        entry: 'app/index.js', platform, dev: false, minify: true, out, sourceMap: true,
      });
      // Metro writes an indexed source map: one section for each module.
      const sources = JSON.parse(map).sections.flatMap((section) => section.map.sources)
        .map((source) => path.resolve(__dirname, source));
      for (const library of LIBRARIES) {
        if (!sources.includes(path.join(__dirname, 'node_modules', library))) {
          throw new Error(`${platform}: ${library} is not in the bundle`);
        }
      }
      // Nothing may come from the root's node_modules, which holds the web's React.
      const outside = sources.filter((source) => source.startsWith(path.join(__dirname, '..', 'node_modules')));
      if (outside.length) throw new Error(`${platform}: bundled from outside this folder: ${outside[0]}`);
      console.log(`${platform}: bundled ${sources.length} modules, with ${LIBRARIES.join(' and ')}`);
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
