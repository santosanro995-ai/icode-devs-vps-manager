FROM lscr.io/linuxserver/openssh-server:latest

RUN apt-get update && apt-get install -y --no-install-recommends htop && rm -rf /var/lib/apt/lists/*

COPY icodevps.sh /etc/profile.d/icodevps.sh
RUN chmod 755 /etc/profile.d/icodevps.sh
