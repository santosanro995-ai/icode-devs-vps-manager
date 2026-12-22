#!/bin/bash
[ -n "$PS1" ] || return 0
[ -n "$ICODEDEVS_BANNER_SHOWN" ] && return 0
export ICODEDEVS_BANNER_SHOWN=1

printf '\\033[1;36m'
cat <<'BANNER'
██╗ ██████╗ ██████╗ ██████╗ ███████╗
██║██╔════╝██╔═══██╗██╔══██╗██╔════╝
██║██║     ██║   ██║██║  ██║█████╗
██║██║     ██║   ██║██║  ██║██╔══╝
██║╚██████╗╚██████╔╝██████╔╝███████╗
╚═╝ ╚═════╝ ╚═════╝ ╚═════╝ ╚══════╝
BANNER
printf '\\033[0m'

echo "       ICODEDEVS"
echo "    VPS MANAGEMENT"
echo "--------------------------------"
echo "SERVER STATUS : ONLINE"
echo "HOST          : ${ICODEDEVS_HOST:-PENDING}"
echo "PORT          : ${ICODEDEVS_PORT:-PENDING}"
echo "USERNAME      : ${USER:-icode}"
echo "PASSWORD      : ********"
echo "--------------------------------"
