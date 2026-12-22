ARG BASE_IMAGE=debian:12-slim
FROM ${BASE_IMAGE}

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssh-server sudo bash htop procps iproute2 iputils-ping \
    curl wget nano vim ca-certificates tzdata passwd \
    && rm -rf /var/lib/apt/lists/*

COPY entrypoint.sh /entrypoint.sh
RUN chmod 755 /entrypoint.sh \
    && mkdir -p /run/sshd /root/.ssh \
    && touch /root/.bashrc

EXPOSE 2222
ENTRYPOINT ["/entrypoint.sh"]
