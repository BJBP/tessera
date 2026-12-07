#!/usr/bin/env bash
# Creates a Tessera module from a template: modules/<id>/module.json, apps/web/src/modules/<id>/ (manifest and one
# block with a text), and the module's entry in MODULES (apps/web/src/modules/index.ts) and in the es and en translations.
#
# Usage:
#   scripts/new-module.sh <id>     e.g. scripts/new-module.sh stock
#   scripts/new-module.sh --help
#
# The id starts with a lowercase letter and has 2 to 31 characters: lowercase letters, digits and hyphens.
# Everything is checked before a file is written. The script refuses to run when the module already exists;
# the edits to MODULES and to the translations do nothing when they are already in place.
set -euo pipefail

usage() {
  cat <<'EOF'
Usage: scripts/new-module.sh <id>

Creates the module <id> from a template:
  modules/<id>/module.json
  apps/web/src/modules/<id>/manifest.ts and <Name>Block.tsx
and adds it to MODULES and to the es and en translations.

The id starts with a lowercase letter and has 2 to 31 characters (lowercase letters, digits, hyphens).
Exit codes: 0 done, 1 the module already exists or a file is missing, 2 wrong arguments.
EOF
}

if [[ $# -eq 0 ]]; then
  usage >&2
  exit 2
fi
case "$1" in
  -h | --help)
    usage
    exit 0
    ;;
esac
if [[ $# -ne 1 ]]; then
  echo "error: expected one module id" >&2
  usage >&2
  exit 2
fi

ID="$1"
if [[ ! $ID =~ ^[a-z][a-z0-9-]{1,30}$ ]]; then
  echo "error: the id must start with a lowercase letter and use lowercase letters, digits or hyphens (2 to 31 characters): $ID" >&2
  exit 2
fi

# The camelCase name of the manifest export (my-module -> myModule) must be a valid JavaScript name.
IFS='-' read -ra PARTS <<< "$ID"
CAMEL=""
for i in "${!PARTS[@]}"; do
  if [[ $i -eq 0 ]]; then
    CAMEL+="${PARTS[$i]}"
  else
    CAMEL+="${PARTS[$i]^}"
  fi
done
PASCAL="${CAMEL^}"
case "$CAMEL" in
  break | case | catch | class | const | continue | debugger | default | delete | do | else | enum | export | extends \
    | false | finally | for | function | if | implements | import | in | instanceof | interface | let | new | null | package \
    | private | protected | public | return | static | super | switch | this | throw | true | try | typeof | var | void \
    | while | with | yield | await | undefined)
    echo "error: $ID cannot be a module id: it is a reserved word in the code" >&2
    exit 2
    ;;
esac

# Words for the default title: my-module -> My module.
TITLE="${ID//-/ }"
TITLE="${TITLE^}"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODULE_DIR="$ROOT/modules/$ID"
PANEL_DIR="$ROOT/apps/web/src/modules/$ID"
INDEX="$ROOT/apps/web/src/modules/index.ts"
ES="$ROOT/apps/web/src/locales/es.json"
EN="$ROOT/apps/web/src/locales/en.json"

if [[ -e $MODULE_DIR || -e $PANEL_DIR ]]; then
  echo "error: the module $ID already exists ($MODULE_DIR or $PANEL_DIR)" >&2
  exit 1
fi
for file in "$INDEX" "$ES" "$EN"; do
  if [[ ! -f $file ]]; then
    echo "error: missing $file" >&2
    exit 1
  fi
done
if ! command -v python3 > /dev/null; then
  echo "error: python3 is needed to edit the translations" >&2
  exit 1
fi

# Phase 1, no writes: the index must have the MODULES list in the expected form and the translations must parse.
python3 - check "$ROOT" "$ID" "$CAMEL" <<'PY'
import json
import re
import sys

mode, root, mod_id, camel = sys.argv[1:5]
index_path = f"{root}/apps/web/src/modules/index.ts"
with open(index_path, encoding="utf-8") as handle:
    index = handle.read()
if not re.search(r"export const MODULES: ModuleManifest\[\] = \[[^\]]*\];", index):
    sys.exit(f"error: MODULES in {index_path} is not a single-line array literal")
for lang in ("es", "en"):
    path = f"{root}/apps/web/src/locales/{lang}.json"
    with open(path, encoding="utf-8") as handle:
        data = json.load(handle)
    if mod_id in data:
        sys.exit(f"error: the {lang} translations already have a key {mod_id}")
PY

# Phase 2: the module's files.
mkdir -p "$MODULE_DIR" "$PANEL_DIR"

cat > "$MODULE_DIR/module.json" <<EOF
{
  "id": "$ID",
  "name": "$TITLE",
  "description": "Example module created by scripts/new-module.sh. Edit the name and the description.",
  "version": "0.1.0",
  "category": "operation",
  "kind": "blocks",
  "enabledByDefault": true
}
EOF

cat > "$PANEL_DIR/manifest.ts" <<EOF
/**
 * The $ID module: one block, $ID.main, with a text. Its id, version and category are copied in
 * modules/$ID/module.json. Created by scripts/new-module.sh; change it freely.
 */
import type { ModuleManifest } from '../../core/types';
import ${PASCAL}Block from './${PASCAL}Block';

export const $CAMEL: ModuleManifest = {
  id: '$ID',
  name: '$ID.name',
  description: '$ID.description',
  version: '0.1.0',
  category: 'operation',
  enabledByDefault: true,
  blocks: [],
  screenBlocks: [
    {
      id: '$ID.main',
      title: '$ID.blocks.main.title',
      description: '$ID.blocks.main.description',
      Component: ${PASCAL}Block,
    },
  ],
};
EOF

cat > "$PANEL_DIR/${PASCAL}Block.tsx" <<EOF
/**
 * $TITLE block: a text from the translations. Created by scripts/new-module.sh; replace the text with the real content.
 */
import { useTranslation } from 'react-i18next';

export default function ${PASCAL}Block() {
  const { t } = useTranslation();
  return <div className="p-4 text-sm leading-relaxed">{t('$ID.blocks.main.text')}</div>;
}
EOF

# Phase 3: MODULES and the translations. Each edit does nothing when it is already in place.
python3 - apply "$ROOT" "$ID" "$CAMEL" "$TITLE" <<'PY'
import json
import re
import sys

mode, root, mod_id, camel, title = sys.argv[1:6]


def add_import(source):
    line = f"import {{ {camel} }} from './{mod_id}/manifest';"
    if f"from './{mod_id}/manifest'" in source:
        return source
    lines = source.split("\n")
    last = max(i for i, text in enumerate(lines) if re.match(r"^import .* from '\./", text))
    lines.insert(last + 1, line)
    return "\n".join(lines)


def add_to_modules(source):
    match = re.search(r"export const MODULES: ModuleManifest\[\] = \[([^\]]*)\];", source)
    items = [item.strip() for item in match.group(1).split(",") if item.strip()]
    if camel in items:
        return source
    items.append(camel)
    return source[: match.start(1)] + ", ".join(items) + source[match.end(1):]


index_path = f"{root}/apps/web/src/modules/index.ts"
with open(index_path, encoding="utf-8") as handle:
    index = handle.read()
index = add_to_modules(add_import(index))
with open(index_path, "w", encoding="utf-8") as handle:
    handle.write(index)

texts = {
    "es": {
        "description": "Módulo de ejemplo creado con scripts/new-module.sh.",
        "block_description": "Bloque de ejemplo. Cámbialo en su carpeta de apps/web/src/modules.",
        "text": f"Texto de ejemplo de {title}.",
    },
    "en": {
        "description": "Example module created with scripts/new-module.sh.",
        "block_description": "Example block. Change it in its folder under apps/web/src/modules.",
        "text": f"Example text of {title}.",
    },
}
for lang, values in texts.items():
    path = f"{root}/apps/web/src/locales/{lang}.json"
    with open(path, encoding="utf-8") as handle:
        text = handle.read()
    data = json.loads(text)
    if mod_id in data:
        continue
    entry = {
        mod_id: {
            "name": title,
            "description": values["description"],
            "blocks": {
                "main": {
                    "title": title,
                    "description": values["block_description"],
                    "text": values["text"],
                }
            },
        }
    }
    # Insert the new key before the last closing brace, so the rest of the file keeps its exact text.
    body = json.dumps(entry, indent=2, ensure_ascii=False)
    inner = body[2:-2]
    close = text.rstrip().rfind("}")
    updated = text[:close].rstrip() + ",\n" + inner + "\n" + text[close:]
    json.loads(updated)
    with open(path, "w", encoding="utf-8") as handle:
        handle.write(updated)
PY

echo "Module $ID created:"
echo "  modules/$ID/module.json"
echo "  apps/web/src/modules/$ID/ (manifest.ts, ${PASCAL}Block.tsx)"
echo "  MODULES in apps/web/src/modules/index.ts, and es/en translations"
echo "Next: cd apps/web && npm run typecheck && npm test"
