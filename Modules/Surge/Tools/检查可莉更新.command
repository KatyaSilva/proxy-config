#!/bin/zsh
# Run from Finder or any working directory.
cd -- "${0:A:h}" || exit 1
export PATH="$PATH:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin"
if ! command -v node >/dev/null; then
  nodes=("${NVM_DIR:-$HOME/.nvm}"/versions/node/v*/bin/node(Nn))
  if (( ${#nodes} )); then
    export PATH="${nodes[-1]:h}:$PATH"
  fi
fi
if command -v node >/dev/null; then
  node ./kelee.mjs "$@"
  result=$?
else
  echo "需要 Node.js 18 或更高版本。"
  result=1
fi
if [[ -t 0 ]]; then
  read -r "?按回车键关闭窗口。"
fi
exit "$result"
