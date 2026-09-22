const fs = require('fs');

const path = 'vitest.coverage.config.mts';
let content = fs.readFileSync(path, 'utf8');

if (!content.includes("'src/lib/audit.ts'")) {
  content = content.replace(
    "'src/lib/events.ts',",
    "'src/lib/events.ts',\n        'src/lib/audit.ts',"
  );
  fs.writeFileSync(path, content);
}
