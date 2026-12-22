FROM lscr.io/linuxserver/openssh-server:latest

RUN apk add --no-cache htop

COPY icodevps.sh /etc/profile.d/icodevps.sh
RUN chmod 755 /etc/profile.d/icodevps.sh
