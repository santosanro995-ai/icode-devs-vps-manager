#!/bin/bash

case "$-" in
  *i*) ;;
  *) return 0 ;;
esac

[ -n "${ICODEDEVS_BANNER_SHOWN:-}" ] && return 0
export ICODEDEVS_BANNER_SHOWN=1

printf '\033[1;36m'
cat <<'BANNER'
  ___ ____ ___  ____  _____ _____ __   __ ____
 |_ _/ ___/ _ \|  _ \| ____| ____|\ \ / / ___|
  | | |  | | | | | | |  _| |  _|   \ V /\___ \
  | | |__| |_| | |_| | |___| |___   | |  ___) |
 |___\____\___/|____/|_____|_____|  |_| |____/
BANNER
printf '\033[0m'

printf '\033[1;32m'
printf '             ICODEDEVS VPS MANAGEMENT\n'
printf '%s\n' '--------------------------------------------'
printf 'SERVER STATUS : ONLINE\n'
printf 'HOST          : %s\n' "${ICODEDEVS_HOST:-PENDING}"
printf 'PORT          : %s\n' "${ICODEDEVS_PORT:-PENDING}"
printf 'USERNAME      : %s\n' "${USER:-icode}"
printf 'PASSWORD      : ********\n'
printf '%s\n' '--------------------------------------------'
printf '\033[0m'
