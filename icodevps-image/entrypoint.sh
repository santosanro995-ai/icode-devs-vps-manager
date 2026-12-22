#!/bin/bash
set -e

if [ -z "${ROOT_PASSWORD:-}" ]; then
  echo "ERROR: ROOT_PASSWORD belum diatur."
  exit 1
fi

printf 'root:%s\n' "$ROOT_PASSWORD" | chpasswd
mkdir -p /run/sshd /var/run/sshd
ssh-keygen -A

sed -i 's/^#*Port .*/Port 2222/' /etc/ssh/sshd_config
sed -i 's/^#*PermitRootLogin .*/PermitRootLogin yes/' /etc/ssh/sshd_config
sed -i 's/^#*PasswordAuthentication .*/PasswordAuthentication yes/' /etc/ssh/sshd_config

grep -q '^Port 2222$' /etc/ssh/sshd_config || echo 'Port 2222' >> /etc/ssh/sshd_config
grep -q '^PermitRootLogin yes$' /etc/ssh/sshd_config || echo 'PermitRootLogin yes' >> /etc/ssh/sshd_config
grep -q '^PasswordAuthentication yes$' /etc/ssh/sshd_config || echo 'PasswordAuthentication yes' >> /etc/ssh/sshd_config

cat > /root/.bashrc <<'BASHRC'
case "$-" in
  *i*)
    clear 2>/dev/null || true
    printf '\033[1;36m'
    cat <<'BANNER'
  ___ ____ ___ ___  ___ _____ _____ ___   ___
 |_ _/ ___/ _ \|   \| __|_   _| ____/ __| / __|
  | | |  | | | | |) | _|  | | |  _| \__ \ \__ \
 |___\____\___/|___/|___| |_| |_____|___/ |___/

          VPS MANAGEMENT
BANNER
    printf '\033[0m'
    echo "Operating System : $(. /etc/os-release && echo "$PRETTY_NAME")"
    echo "SSH User         : root"
    echo "SSH Port         : 2222"
    echo "---------------------------------------------"
    PS1='\[\e[1;32m\]root@icodevps\[\e[0m\]:\[\e[1;34m\]\w\[\e[0m\]# '
  ;;
esac
BASHRC

cat > /root/.profile <<'PROFILE'
if [ -n "$BASH_VERSION" ]; then
  [ -f "$HOME/.bashrc" ] && . "$HOME/.bashrc"
fi
PROFILE

exec /usr/sbin/sshd -D -e
