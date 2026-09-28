#!/usr/bin/env bash
# Carga las variables de entorno desde .env y arranca la app de Spring Boot
# en modo desarrollo. Requiere que Postgres ya esté corriendo (docker compose up -d).
#
# Uso: ./scripts/dev-run.sh

set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "ERROR: no existe el archivo .env en la raíz del proyecto." >&2
  echo "Copia .env.example a .env y completa los valores reales antes de continuar." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

./mvnw spring-boot:run
