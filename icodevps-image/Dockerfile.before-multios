FROM lscr.io/linuxserver/openssh-server:latest

RUN apk add --no-cache htop sudo \
    && mkdir -p /etc/sudoers.d \
    && printf 'icode ALL=(ALL) NOPASSWD: ALL\\n' > /etc/sudoers.d/icode \
    && chmod 440 /etc/sudoers.d/icode

COPY icodevps.sh /etc/profile.d/icodevps.sh
RUN chmod 755 /etc/profile.d/icodevps.sh
